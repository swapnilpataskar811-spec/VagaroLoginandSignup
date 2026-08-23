import sql from 'mssql';

// 🔧 Configure DB connection
const dbConfig: sql.config = {
  user: process.env.DB_USER || 'dev',
  password: process.env.DB_PASS || '@De#$t64(hETy]fzVT42',
  server: process.env.DB_SERVER || 'db-dev-us02-01.database.windows.net',
  database: process.env.DB_NAME || 'Vagaro_SP_20251203_US02',
  options: {
    encrypt: true,
    trustServerCertificate: true, // For dev/local
  },
};

/**
 * Executes the Vagaro Payroll cleanup/reset SQL queries before onboarding.
 * Supports both single and multiple Business IDs.
 */
export async function resetBusinessData(businessIds: number | number[]): Promise<void> {
  const ids = Array.isArray(businessIds) ? businessIds : [businessIds]; // normalize input

  try {
    console.log(`\n🟡 Connecting to DB...`);
    const pool = await sql.connect(dbConfig);
    console.log(`✅ Connected to database: ${dbConfig.database}`);

    for (const businessId of ids) {
      console.log(`\n🧹 Running cleanup queries for BusinessID: ${businessId}...`);

      const start = Date.now();

      const query = `
        DECLARE @BusinessID BIGINT = ${businessId};
        EXEC uspUpdateVagaroPayrollTicket @BusinessId = @BusinessID, @Type = 1;

        -- Threshold cleanup
        SELECT * FROM tblBusinessThreshold WHERE BusinessID = @BusinessID;
        DELETE FROM tblBusinessThreshold WHERE BusinessID = @BusinessID;
        
        -- Multilocation Checkbox Delete
        select * from tblgustomultilocation where multilocationbusinessid in (@BusinessID)
        delete from tblgustomultilocation where multilocationbusinessid in (@BusinessID)
 
        -- Gusto configuration cleanup
        SELECT * FROM tblGustoConfigurations WHERE BusinessID = @BusinessID;
        DELETE FROM tblGustoConfigurations WHERE BusinessID = @BusinessID;
      `;

      const result = await pool.request().query(query);

      const duration = ((Date.now() - start) / 1000).toFixed(2);
      console.log(`✅ Cleanup completed for BusinessID ${businessId} in ${duration}s`);
      console.log(`Affected rows:`, result.rowsAffected);
      //console.log(result);
    }

    await pool.close();
    console.log(`\n🔒 Connection closed.`);
  } catch (error) {
    console.error(`❌ DB Query Execution Failed:`, error);
  }
}
