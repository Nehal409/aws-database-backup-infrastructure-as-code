import { StackProps } from 'aws-cdk-lib';
import { Bucket } from 'aws-cdk-lib/aws-s3';

export interface EventBridgeStackProps extends StackProps {
  databaseBackupBucketName: string;
  databaseBackupBucketArn: string;
  lambdaLayerBucket: Bucket;
  lambdaLayerFileName: string;
  vpcId: string;
}
