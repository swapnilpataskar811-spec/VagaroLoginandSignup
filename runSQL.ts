import { resetBusinessData } from './helpers/dbHelper.js';

(async () => {
    try {
        console.log('🟡 Starting SQL cleanup...');
        await resetBusinessData([5137334]);
        console.log('✅ SQL cleanup done.');
    } catch (err) {
        console.error('❌ Error executing SQL cleanup:', err);
    } finally {
        process.exit(0);
    }
})();


//node --loader ts-node/esm runSQL.ts