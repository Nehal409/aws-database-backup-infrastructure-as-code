import { CfnOutput, Duration, Stack, StackProps } from 'aws-cdk-lib';
import { Bucket, BucketEncryption } from 'aws-cdk-lib/aws-s3';
import { Construct } from 'constructs';
import { projectPrefix } from '../src/utils/project-prefix';

export class S3BucketStack extends Stack {
  public readonly databaseBackupBucketName: string;
  public readonly databaseBackupBucketArn: string;
  public readonly lambdaLayerBucket: Bucket;
  public readonly lambdaLayerBucketName: string;

  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    // Create database backup S3 bucket
    const databaseBackupBucket = new Bucket(
      this,
      projectPrefix('database-backup'),
      {
        bucketName: projectPrefix('database-backup'),
        encryption: BucketEncryption.S3_MANAGED,
        versioned: true,
        lifecycleRules: [
          {
            id: '1MonthRetentionRule',
            expiration: Duration.days(30), // Automatically delete objects after 30 days
          },
        ],
      },
    );

    // Save the database bucket ARN and Name for other stacks to use
    this.databaseBackupBucketName = databaseBackupBucket.bucketName;
    this.databaseBackupBucketArn = databaseBackupBucket.bucketArn;

    // Create the Lambda layer S3 bucket
    const lambdaLayerBucket = new Bucket(this, projectPrefix('lambda-layer'), {
      bucketName: projectPrefix('lambda-layer'),
      encryption: BucketEncryption.S3_MANAGED,
    });

    // Save the Lambda layer bucket and bucket name for other stacks to use
    this.lambdaLayerBucket = lambdaLayerBucket;
    this.lambdaLayerBucketName = lambdaLayerBucket.bucketName;

    // Output the database backup bucket ARN
    new CfnOutput(this, 'DatabaseBackupBucketArnOutput', {
      value: this.databaseBackupBucketArn,
      description: 'The ARN of the database backup S3 bucket',
      exportName: `${projectPrefix('database-backup-bucket-arn')}`,
    });

    // Output the database backup bucket Name
    new CfnOutput(this, 'DatabaseBackupBucketNameOutput', {
      value: this.databaseBackupBucketName,
      description: 'The name of the database backup S3 bucket',
      exportName: `${projectPrefix('database-backup-bucket-name')}`,
    });

    // Output the lambda layer bucket Name
    new CfnOutput(this, 'LambdaLayerBucketNameOutput', {
      value: this.lambdaLayerBucketName,
      description: 'The name of the lambda layer S3 bucket',
      exportName: `${projectPrefix('lambda-layer-bucket-name')}`,
    });
  }
}
