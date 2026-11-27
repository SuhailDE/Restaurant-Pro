import { isUsingMongo } from '../config/db.js';
import { createLocalModel } from '../config/localStore.js';

export function createAdaptiveModel(collectionName, mongooseModel, defaultsFn = (d) => d) {
  const localModel = createLocalModel(collectionName, defaultsFn);
  return new Proxy(
    {},
    {
      get(_, prop) {
        const target = isUsingMongo() ? mongooseModel : localModel;
        const val = target[prop];
        if (typeof val === 'function') {
          return val.bind(target);
        }
        return val;
      },
    }
  );
}
