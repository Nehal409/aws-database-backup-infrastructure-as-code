import { CfnOutput, Stack } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as path from 'path';
import { LambdaLayerStackProps } from '../src/interfaces/lambdaLayer.interface';
import { uploadFileToBucket } from '../src/services/s3/uploadFileToS3';
import { projectPrefix } from '../src/utils/project-prefix';

export class LambdaLayerStack extends Stack {
  public readonly lambdaLayerFileName: string;

  constructor(scope: Construct, id: string, props: LambdaLayerStackProps) {
    super(scope, id, props);

    // Construct the absolute path for the file
    const filePath = path.join(__dirname, '../assets/mysql-layer.zip');

    // Dynamically derive the filename
    this.lambdaLayerFileName = path.basename(filePath);

    // Upload the Lambda layer file to the S3 bucket
    this.uploadLambdaLayerFile(filePath);

    // Output the lambda layer file name
    new CfnOutput(this, 'LambdaLayerFileNameOutput', {
      value: this.lambdaLayerFileName,
      description: 'The name of the lambda layer file',
      exportName: `${projectPrefix('lambda-layer-file-name')}`,
    });
  }

  private async uploadLambdaLayerFile(filePath: string) {
    try {
      await uploadFileToBucket(this.lambdaLayerFileName, filePath);
    } catch (error) {
      console.error('Error uploading Lambda layer file:', error);
    }
  }
}
