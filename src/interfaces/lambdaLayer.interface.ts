import { StackProps } from 'aws-cdk-lib';

export interface LambdaLayerStackProps extends StackProps {
  lambdaLayerBucketName: string;
}
