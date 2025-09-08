import { CfnOutput, Stack, StackProps, Tags } from 'aws-cdk-lib';
import {
  GatewayVpcEndpoint,
  GatewayVpcEndpointAwsService,
  SubnetType,
  Vpc,
} from 'aws-cdk-lib/aws-ec2';
import { StringParameter } from 'aws-cdk-lib/aws-ssm';
import { Construct } from 'constructs';
import { projectPrefix } from '../src/utils/project-prefix';

export class CustomVpcStack extends Stack {
  public readonly vpcId: string;

  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    const customVpc = new Vpc(this, projectPrefix('custom-vpc'), {
      vpcName: `${projectPrefix('ehsaan-custom-vpc')}`,
      cidr: '15.0.0.0/16', // Define CIDR range for the VPC
      maxAzs: 2,
      natGateways: 0, // NAT Gateways are 0 because currently we will not be using Private Subnets
      subnetConfiguration: [
        {
          cidrMask: 24,
          name: 'public-subnet',
          subnetType: SubnetType.PUBLIC,
        },
        {
          cidrMask: 24,
          name: 'private-subnet',
          subnetType: SubnetType.PRIVATE_WITH_EGRESS,
        },
      ],
    });

    // Tags on VPC
    Tags.of(customVpc).add('Name', 'Custom VPC');
    Tags.of(customVpc).add('Environment', 'Production');
    Tags.of(customVpc).add('Project', 'EhsaanCRM');

    // Create a Gateway Endpoint for S3 to allow Lambda to access S3
    const s3GatewayVpcEndpoint = new GatewayVpcEndpoint(
      this,
      'S3GatewayVpcEndpoint',
      {
        vpc: customVpc,
        service: GatewayVpcEndpointAwsService.S3,
        subnets: [
          { subnetType: SubnetType.PUBLIC },
          { subnetType: SubnetType.PRIVATE_WITH_EGRESS },
        ],
      },
    );

    // Tags on Gateway VPC Endpoint (S3)
    Tags.of(s3GatewayVpcEndpoint).add('Name', 'S3 - Gateway');
    Tags.of(s3GatewayVpcEndpoint).add('Service', 'S3');
    Tags.of(s3GatewayVpcEndpoint).add('Environment', 'Production');

    // Create an SSM parameters which store export VPC ID
    new StringParameter(this, 'VPC_ID', {
      parameterName: `/VpcProvider/VPC_ID`,
      stringValue: customVpc.vpcId,
    });

    // Save the VPC ID for other stacks to use
    this.vpcId = customVpc.vpcId;

    // Output the VPC ID
    new CfnOutput(this, 'VpcId', {
      value: this.vpcId,
      description: 'The ID of the custom VPC',
      exportName: `${projectPrefix('custom-vpc-id')}`,
    });
  }
}
