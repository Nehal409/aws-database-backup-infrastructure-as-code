import path = require('path');
import { Duration, Stack } from 'aws-cdk-lib';
import { Runtime, Tracing } from 'aws-cdk-lib/aws-lambda';
import {
  LogLevel,
  NodejsFunction,
  NodejsFunctionProps,
} from 'aws-cdk-lib/aws-lambda-nodejs';
import { projectPrefix } from '../src/utils/project-prefix';

export const getNodejsFunction = (
  stack: Stack,
  functionName: string,
  extraProps?: NodejsFunctionProps,
): NodejsFunction =>
  new NodejsFunction(stack, `${projectPrefix(functionName)}`, {
    ...lambdaProps,
    ...extraProps,
    entry: path.join(
      `${__dirname}`,
      `../src/services/lambda/${functionName}.ts`,
    ),
    timeout: Duration.seconds(30),
  });

export const lambdaProps = {
  bundling: { logLevel: LogLevel.DEBUG, minify: true, sourceMap: true },
  runtime: Runtime.NODEJS_LATEST,
  tracing: Tracing.ACTIVE,
  memorySize: 128,
};
