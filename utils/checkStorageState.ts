import fs from 'fs';

export function validateStorageState(storagePath: string = 'storageState.json') {
    if (fs.existsSync(storagePath) && fs.readFileSync(storagePath, 'utf-8').trim().length > 0) {
        console.log(`✅ "${storagePath}" is available and contains data.`);
    } else {
        console.log(`❌ "${storagePath}" is missing or empty. Please login and generate a valid storage state.`);
        process.exit(1);
    }
}
