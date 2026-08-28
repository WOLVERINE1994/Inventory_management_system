import { generateIntelligence } from "../src/server/intelligence/generation-service"; import { db } from "../src/server/db/client";
generateIntelligence().then(result=>console.log(JSON.stringify(result,null,2))).finally(()=>db.$disconnect());
