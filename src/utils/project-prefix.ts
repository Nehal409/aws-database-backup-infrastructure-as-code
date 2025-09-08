import { config } from '../../config';
import { ENV } from '../enums/envType';

/**
 * Adds prefix in the following format
 *
 * `{PROJECT Name}-{PROJECT ENVIRONMENT}-{DEVELOPER NAME}-{PASSED STRING}`
 * or
 * `{PROJECT Name}-{PROJECT ENVIRONMENT}-{PASSED STRING}` if not in development environment
 */
export const projectPrefix = (str?: string) => {
  const basePrefix = `${config.app.projectName}-${config.app.env}`;
  if (config.app.env === ENV.DEVELOPMENT) {
    const prefix = `${basePrefix}-${config.app.developerName}`;
    return str ? `${prefix}-${str}` : prefix;
  } else {
    return str ? `${basePrefix}-${str}` : basePrefix;
  }
};
