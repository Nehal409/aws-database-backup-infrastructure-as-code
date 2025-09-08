# AWS CDK TypeScript Project for Daily Database Backups

This project sets up an automated daily backup system for a database hosted on an EC2 instance. It leverages AWS services such as Lambda, S3, and EventBridge, all provisioned and managed using AWS CDK in TypeScript.

## Project Overview

The setup includes:
- A **Custom VPC** for secure networking.
- A **Lambda Function**  operating within the same VPC as the database to create backups and upload them to S3.
- **S3 Buckets** for storing backups and Lambda layers.
- **EventBridge** to schedule the Lambda function for daily execution.

---

## Setup Instructions

1. **Clone the Repository**:
   ```bash
   git clone git@github.com:Nehal409/aws-database-backup-infrastructure-as-code.git
   cd aws-database-backup-infrastructure-as-code
   ```

2. **Create Environment File**:
   - Duplicate `.env.example` and rename it to `.env`.
   - Populate the file with your AWS account details and other required values.

3. **Install Dependencies**:
   ```bash
   npm install
   ```

4. **Synthesize CDK App**:
   - Ensure AWS CDK is globally installed:
     ```bash
     npm install -g aws-cdk
     ```
   - Synthesize the CDK app:
     ```bash
     cdk synth
     ```

5. **Deploy All Stacks**:
   ```bash
   cdk deploy --all
   ```

---

## CDK Stacks

1. **Custom VPC Stack**:
   - Creates a custom VPC with public and private subnets.
   - Configures VPC endpoint (Gateway) for S3.
   - Saves the VPC ID to AWS SSM Parameter Store for use by other stacks.

2. **Lambda Layer Stack**:
   - Uploads MySQL Lambda layers to an S3 bucket.

3. **S3 Bucket Stack**:
   - Creates two buckets:
     - **Database Backup Bucket**: Stores daily backups with a 30-day retention policy.
     - **Lambda Layer Bucket**: Stores Lambda layers for reusability.

4. **EventBridge Stack**:
   - Provisions a Lambda function to perform database backups.
   - Configures the function to:
     - Use the same VPC as the database.
     - Fetch credentials from environment variables and decrypt them.
     - Connect to the database via its private IP.
     - Generate backups using **mysqldump**.
     - Upload the backups to S3.
   - Schedules the Lambda function for daily execution using EventBridge Rule.

---

## Key Features and Architecture

- **Secure Networking**:
  - Lambda operates in the same VPC as the database for private connectivity.
  - The VPC's ID is stored in AWS SSM Parameter Store for seamless sharing across stacks.
  - Security groups ensure that the Lambda can connect to the database on the appropriate port.

- **Efficient Storage**:
  - Database backup files are stored in an S3 bucket with a lifecycle rule to delete objects after 30 days.

- **Reusable Layers**:
  - Lambda layers containing MySQL dependencies are stored in a dedicated S3 bucket for efficient and reusable deployments.

- **Scalable VPC Endpoints**:
  - A VPC gateway endpoint for S3 allows Lambda to interact with S3 without public internet access.

---

## Notes

- Ensure that both the Lambda and database security groups are correctly configured:
  - Lambda's security group (`Lambda-SG`) allows traffic to the database security group (`DB-SG`).
  - `DB-SG` permits inbound connections from `Lambda-SG` on the database port.

- Use AWS_REGION and AWS_ACCOUNT environment variables to manage resources across AWS accounts and regions.

- Ensure proper IAM policies for Lambda to access S3, and EventBridge.