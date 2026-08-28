import { db } from "../src/server/db/client";
import { calculateAndPersistInventory } from "../src/server/inventory/calculation-service";

calculateAndPersistInventory()
  .then((result) => console.log(JSON.stringify(result, null, 2)))
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
