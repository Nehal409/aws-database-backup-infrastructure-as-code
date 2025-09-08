import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { exec } from 'child_process';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { promisify } from 'util';

const execPromise = promisify(exec);
const {
  AWS_DEF_REGION: region,
  BUCKET_NAME: bucketName,
  DB_PORT: port,
  DB_USERNAME: username,
  DB_HOST,
  DB_NAME,
  DB_PASSWORD,
  KEY,
} = process.env;

const s3Client = new S3Client({ region });

export const handler = async (event: any) => {
  try {
    const password = decrypt(DB_PASSWORD, KEY);
    const dbName = decrypt(DB_NAME, KEY);
    const host = decrypt(DB_HOST, KEY);

    // Prepare the backup file path
    const backupFileName = `backup-${dbName}-${Date.now()}.sql`;
    const backupFilePath = path.join('/tmp', backupFileName);

    // Generate the MySQL backup command
    const dumpCommand = `mysqldump -h ${host} -P ${port} -u ${username} -p'${password}' ${dbName} > ${backupFilePath}`;
    console.log('Running backup command...');

    // Execute the MySQL dump command
    await execPromise(dumpCommand);

    // Verify the backup file exists
    if (!fs.existsSync(backupFilePath)) {
      throw new Error('Backup file was not created');
    }

    // Upload the backup file to S3
    const fileStream = fs.createReadStream(backupFilePath);
    const uploadCommand = new PutObjectCommand({
      Bucket: bucketName,
      Key: backupFileName,
      Body: fileStream,
    });

    console.log('Uploading backup to S3...');
    await s3Client.send(uploadCommand);

    console.log(
      `Backup successfully uploaded to S3: ${bucketName}/${backupFileName}`,
    );

    // Clean up the temporary file
    fs.unlinkSync(backupFilePath);

    return event;
  } catch (error) {
    console.error('Error during database backup:', error);
  }
};

const decrypt = (encryptedText: any, key: any) => {
  const [iv, encrypted] = encryptedText
    .split(':')
    .map((part: any) => Buffer.from(part, 'hex'));
  const decipher = crypto.createDecipheriv(
    'aes-256-cbc',
    Buffer.from(key, 'hex'),
    iv,
  );
  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]);
  return decrypted.toString();
};
