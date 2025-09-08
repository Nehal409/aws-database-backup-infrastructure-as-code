import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import * as fs from 'fs';
import * as path from 'path';
import { config } from '../../../config';
import { projectPrefix } from '../../utils/project-prefix';

const {
  aws: { region },
} = config;

const s3Client = new S3Client({ region });

export const uploadFileToBucket = async (key: string, filePath: string) => {
  // Resolve the absolute path of the file
  const resolvedPath = path.resolve(filePath);

  if (!fs.existsSync(resolvedPath)) {
    throw new Error(`File at path ${resolvedPath} does not exist.`);
  }

  const fileContent = fs.readFileSync(resolvedPath);

  // Passing the explicit bucket name, similar to how we defined it
  // during the bucket creation step in the S3BucketStack
  const bucketName = projectPrefix('lambda-layer');
  const uploadCommand = new PutObjectCommand({
    Bucket: bucketName,
    Key: key,
    Body: fileContent,
  });

  await s3Client.send(uploadCommand);
  console.log(`File '${key}' uploaded successfully to bucket '${bucketName}'.`);

  return { message: 'File successfully uploaded to S3 bucket.' };
};
