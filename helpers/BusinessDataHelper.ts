import { faker } from '@faker-js/faker';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { URLS } from '../config/urls';

export interface BusinessData {
    
    OwnerfName: string;
    OwnerlName: string;
    BusinessName: string;
    Owneremail: string;
    country: string;
    address: string;
    folderPath: string;
    targetFilePath: string;
}

export class BusinessDataHelper {
    static generateBusinessData(): BusinessData {
        const OwnerfName = faker.person.firstName();
        const OwnerlName = faker.person.lastName();

        // Sanitize name parts: remove anything except letters
        const safeFName = OwnerfName.replace(/[^a-zA-Z]/g, '');
        const safeLName = OwnerlName.replace(/[^a-zA-Z]/g, '');

        const BusinessName = faker.person.jobTitle();
        //const Owneremail = `${OwnerfName}${OwnerlName}${Math.floor(Math.random() * 1000)}@yopmail.com`;
        const Owneremail = `${safeFName}${safeLName}${Math.floor(Math.random() * 1000)}@yopmail.com`.toLowerCase();

        // -----------------------------------------
        // ✅ Updated: Correct Desktop detection logic
        // -----------------------------------------

        const userHome = os.homedir();

        // Two possible desktop paths
        const desktopPath1 = path.join(userHome, "Desktop");
        const desktopPath2 = path.join(userHome, "OneDrive - Vagaro Inc", "Desktop");

        // Choose correct Desktop (OneDrive > Local)
        const desktopPath = fs.existsSync(desktopPath2) ? desktopPath2 : desktopPath1;

        // FINAL folder on Desktop
        const folderPath = path.join(desktopPath, "New Business Data") + path.sep;

        // (Your old path — kept as comment, untouched)
        // const folderPath = path.resolve(
        //     'C:/Users/Gajendra.Gos5745/OneDrive - Vagaro Inc/Desktop/New Business Data'
        // ) + path.sep;

        // -----------------------------------------
        // ✅ ONLY CHANGE: file name includes country
        // -----------------------------------------
        const locations = [
            {
                country: 'United States',
                address: '200 E Santa Clara St, Suite 200, San Jose, CA 95113'
                //address: '2443 Mosaic Way, Tyler, Texas, 75701'
                //address: '613 Hope Road, Eatontown, New Jersey, 07724'
                //address: '2117 W Lincoln Ave, Yakima, Washington, 98902'
                //address: '5000 East Hampden Avenue, Denver, Colorado, 80222'
                //address: '711 Mount Vernon Street, Orlando, Florida, 32803'
                //address: '17641 West 12 Mile Road, Southfield, Michigan, 48076'
                //address: '43576 W. Caven dr, Maricopa, Arizona, 85138'
                //address: '3506 Worthington Boulevard, Unit 201, Urbana, MD 21704'
                //address: 'New York University, Manhattan, New York, New York, 10012'
            },
            {
                country: 'United Kingdom',
                address: '24 Borough High St, London SE1 1TL, United Kingdom'
            },
            {
                country: 'Canada',
                address: '111 Sussex Dr, Ottawa, ON K1N 1J1, Canada'
            },
            {
                country: 'Australia',
                address: '1 Capital Hill, Canberra ACT 2600, Australia'
            }
        ];

        const { country, address } = locations[0];

        const fileName = `${BusinessName} - ${country}.txt`;
        const targetFilePath = path.join(folderPath, fileName);

        return {
            OwnerfName,
            OwnerlName,
            BusinessName,
            Owneremail,
            country,
            address,
            folderPath,
            targetFilePath
        };
    }

    static saveBusinessDetailsToFile(data: BusinessData, environment: string): void {
        if (!fs.existsSync(data.folderPath)) {
            fs.mkdirSync(data.folderPath, { recursive: true });
            console.log(`Created folder: ${data.folderPath}`);
        }

        const contentLines = [
            `Country: ${data.country}`,
            `Environment: ${environment}`,
            `Business Name: ${data.BusinessName}`,
            `Username: ${data.Owneremail}/Vagaro@09`
        ];

        const fileContent = contentLines.join('\n');
        fs.writeFileSync(data.targetFilePath, fileContent, 'utf8');
        console.log(`File saved successfully at: ${data.targetFilePath}`);
    }
}
