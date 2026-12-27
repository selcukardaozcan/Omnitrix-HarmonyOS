import { legacyHapTasks } from '@ohos/hvigor-ohos-plugin';
import type { HvigorPlugin, HvigorNode } from '@ohos/hvigor';
import * as fs from 'fs';
import * as path from 'path';

function fixLiteWearableConfigPlugin(): HvigorPlugin {
  return {
    pluginId: 'fixLiteWearableConfigPlugin',
    apply(node: HvigorNode) {
      node.afterNodeEvaluate(() => {
        if (!node.getTaskByName('default@LegacyGenerateLiteCode')) {
          return;
        }
        node.registerTask({
          name: 'default@FixLiteWearableConfig',
          dependencies: ['default@LegacyCompileResource'],
          postDependencies: ['default@LegacyGenerateLiteCode'],
          run(taskContext) {
            const configPath = path.resolve(
              taskContext.modulePath,
              'build/default/intermediates/res/default/config.json'
            );
            if (!fs.existsSync(configPath)) {
              return;
            }
            const cfg = JSON.parse(fs.readFileSync(configPath, 'utf8'));
            if (cfg.app) {
              delete cfg.app.appEnvironments;
              cfg.app.apiVersion = {
                compatible: 7,
                target: 7,
                releaseType: 'Release'
              };
            }
            fs.writeFileSync(configPath, JSON.stringify(cfg, null, '\t'), 'utf8');
          }
        });
      });
    }
  };
}

export default {
  system: legacyHapTasks, /* Built-in plugin of Hvigor. It cannot be modified. */
  plugins: [fixLiteWearableConfigPlugin()] /* Custom plugin to extend the functionality of Hvigor. */
}