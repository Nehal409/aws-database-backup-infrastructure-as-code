import * as dotenv from 'dotenv';
dotenv.config();

const env = process.env.NODE_ENV;

if (!env) {
  throw 'NODE_ENV not present';
}

export const config = {
  /** App related values */
  app: {
    env: String(process.env.NODE_ENV),
    developerName: String(process.env.DEVELOPER_NAME),
    projectName: String(process.env.PROJECT_NAME),
  },
  /** AWS related values */
  aws: {
    region: String(process.env.AWS_REGION),
  },
  /** Database related values */
  database: {
    host: String(process.env.DB_HOST), // Private IP address of the EC2 instance where database is deployed
    username: String(process.env.DB_USERNAME),
    port: String(process.env.DB_PORT),
    dbName: String(process.env.DB_NAME),
    password: String(process.env.DB_PASSWORD),
  },
};
