import { App } from 'aws-cdk-lib';
import 'source-map-support/register';
import {
  CustomVpcStack,
  EventBridgeStack,
  LambdaLayerStack,
  S3BucketStack,
} from '../lib';

const app = new App();
const s3BucketStack = new S3BucketStack(app, 'S3BucketStack', {});
const customVpcStack = new CustomVpcStack(app, 'CustomVpcStack', {
  env: {
    account: process.env.AWS_ACCOUNT, // Needed for the context of SSM
    region: process.env.AWS_REGION,
  },
});
// We pass the bucket name explicitly in the LambdaLayerStack props, not because the LambdaLayerStack uses it internally, but to enforce
// a dependency. By doing this, we ensure that the S3 bucket is created first when deploying all stacks simultaneously.
const lambdaLayerStack = new LambdaLayerStack(app, 'LambdaLayerStack', {
  lambdaLayerBucketName: s3BucketStack.lambdaLayerBucketName,
});
new EventBridgeStack(app, 'EventBridgeStack', {
  databaseBackupBucketArn: s3BucketStack.databaseBackupBucketArn,
  databaseBackupBucketName: s3BucketStack.databaseBackupBucketName,
  lambdaLayerBucket: s3BucketStack.lambdaLayerBucket,
  lambdaLayerFileName: lambdaLayerStack.lambdaLayerFileName,
  vpcId: customVpcStack.vpcId,
  env: {
    account: process.env.AWS_ACCOUNT,
    region: process.env.AWS_REGION,
  },
});
