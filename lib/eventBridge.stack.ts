import { CfnOutput, Stack } from 'aws-cdk-lib';
import { SecurityGroup, Vpc } from 'aws-cdk-lib/aws-ec2';
import { Rule, Schedule } from 'aws-cdk-lib/aws-events';
import { LambdaFunction } from 'aws-cdk-lib/aws-events-targets';
import {
  ManagedPolicy,
  PolicyStatement,
  Role,
  ServicePrincipal,
} from 'aws-cdk-lib/aws-iam';
import { Code, LayerVersion, Runtime } from 'aws-cdk-lib/aws-lambda';
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';
import { Construct } from 'constructs';
import * as crypto from 'crypto';
import { config } from '../config';
import { EventBridgeStackProps } from '../src/interfaces/eventBridge.interface';
import { projectPrefix } from '../src/utils/project-prefix';
import { getNodejsFunction } from './lambda';

const {
  database: { username, dbName, host, password, port },
  aws: { region },
  app: { env },
} = config;

export class EventBridgeStack extends Stack {
  constructor(scope: Construct, id: string, props: EventBridgeStackProps) {
    super(scope, id, props);

    const {
      databaseBackupBucketName,
      databaseBackupBucketArn,
      lambdaLayerBucket,
      lambdaLayerFileName,
    } = props;

    // Encrypt the database credentials
    const encryptionKey = crypto.randomBytes(32).toString('hex');
    const encryptedPassword = this.encrypt(password, encryptionKey);
    const encryptedHost = this.encrypt(host, encryptionKey);
    const encryptedDatabaseName = this.encrypt(dbName, encryptionKey);

    // Import VPC_TD from AWS SSM
    const vpcId = 'vpc-0b4129336be68b723'

    const lambdaEnvironment = {
      NODE_ENV: env,
      AWS_DEF_REGION: region,
      BUCKET_NAME: databaseBackupBucketName,
      DB_PORT: port,
      DB_USERNAME: username,
      DB_HOST: encryptedHost,
      DB_NAME: encryptedDatabaseName,
      DB_PASSWORD: encryptedPassword,
      KEY: encryptionKey, // Passing the encryption key with the data is not ideal, but necessary due to the Lambda function's public subnet limitations. VPC endpoints for accessing Secrets Manager or Parameter Store are currently cost-prohibitive.
    };

    // IAM Role for Lambda
    const lambdaExecutionRole = this.createLambdaExecutionRole(
      databaseBackupBucketArn,
    );

    // Lookup our custom VPC
    const vpc = Vpc.fromLookup(this, 'Ehsaan Custom VPC', {
      vpcId,
    });

    // Lambda Security Group
    const lambdaSecurityGroup = new SecurityGroup(this, 'LambdaSG', {
      vpc,
      description: 'Security group for Lambda function',
    });

    // Lambda Layer
    const lambdaLayer = new LayerVersion(
      this,
      `${projectPrefix('mysql-layer')}`,
      {
        code: Code.fromBucket(lambdaLayerBucket, lambdaLayerFileName),
        compatibleRuntimes: [Runtime.NODEJS_LATEST],
        description: 'Lambda layer for MySQL dependencies',
      },
    );

    // Lambda Function
    const databaseBackupLambda = getNodejsFunction(this, 'databaseBackup', {
      environment: lambdaEnvironment,
      role: lambdaExecutionRole,
      vpc,
      allowPublicSubnet: true,
      securityGroups: [lambdaSecurityGroup],
      layers: [lambdaLayer],
    });

    new CfnOutput(this, 'LambdaFunctionArn', {
      value: databaseBackupLambda.functionArn,
      description: 'The ARN of the lambda function',
    });

    // EventBridge Rule
    this.createEventBridgeRule(databaseBackupLambda);
  }

  private encrypt(text: string, key: string): string {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(
      'aes-256-cbc',
      Buffer.from(key, 'hex'),
      iv,
    );
    const encrypted = Buffer.concat([cipher.update(text), cipher.final()]);
    return `${iv.toString('hex')}:${encrypted.toString('hex')}`;
  }

  /**
   * Create Lambda Execution Role with necessary permissions.
   */
  private createLambdaExecutionRole(databaseBackupBucketArn: string): Role {
    const role = new Role(this, `${projectPrefix('lambda-execution-role')}`, {
      assumedBy: new ServicePrincipal('lambda.amazonaws.com'),
      roleName: `${projectPrefix('lambda-execution-role')}`,
      description: 'Lambda execution role allowing access to CloudWatch and S3',
      managedPolicies: [
        ManagedPolicy.fromManagedPolicyArn(
          this,
          'cloudwatch-full-access',
          'arn:aws:iam::aws:policy/CloudWatchFullAccess',
        ),
        ManagedPolicy.fromManagedPolicyArn(
          this,
          'lambda-vpc-access',
          'arn:aws:iam::aws:policy/service-role/AWSLambdaVPCAccessExecutionRole',
        ),
      ],
    });

    role.addToPolicy(
      new PolicyStatement({
        actions: ['s3:PutObject'],
        resources: [`${databaseBackupBucketArn}/*`],
      }),
    );

    return role;
  }

  /**
   * Create EventBridge Rule to trigger Lambda.
   */
  private createEventBridgeRule(lambdaFunction: NodejsFunction): void {
    // Define EventBridge schedule (runs every 24 hours)
    const CRON_EXPRESSION = {
      minute: '0',
      hour: '0', // Runs at midnight (00:00)
    };

    const rule = new Rule(
      this,
      `${projectPrefix('event-bridge-rule-for-database-backup')}`,
      {
        ruleName: `${projectPrefix('event-bridge-rule-for-database-backup')}`,
        schedule: Schedule.cron(CRON_EXPRESSION),
        targets: [
          new LambdaFunction(lambdaFunction, {
            retryAttempts: 2,
          }),
        ],
      },
    );

    lambdaFunction.addPermission(`${projectPrefix('invoke-lambda')}`, {
      principal: new ServicePrincipal('events.amazonaws.com'),
      sourceArn: rule.ruleArn,
    });

    new CfnOutput(this, 'EventBridgeRule', {
      value: rule.ruleArn,
      description: 'The ARN of the EventBridge rule',
    });
  }
}
