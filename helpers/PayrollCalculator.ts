export class PayrollCalculator {
  parseMoney(val: string | null | undefined): number {
    if (!val) return 0;
    return parseFloat(val.replace(/\$|,/g, '').trim()) || 0;
  }

  extractPayRate(text: string): number {
    return parseFloat(text.match(/\$([\d.]+)/)?.[1] || "0");
  }

  extractHours(text: string): number {
    const h = parseFloat(text.match(/(\d+)h/)?.[1] || "0");
    const m = parseFloat(text.match(/(\d+)m/)?.[1] || "0");
    return h + m / 60;
  }

  round2(n: number) {
    return Math.round(n * 100) / 100;
  }

  // ======================================================
  // ⭐ FIXED FREQUENCY LOGIC
  // ======================================================
  getSalaryPeriods(frequency: string): number {
    const f = frequency.toLowerCase().trim();

    if (f === "biweekly" || f === "bi weekly" || f === "bi-weekly") return 26;
    if (f === "weekly") return 52;
    if (f === "twice per month" || f === "twice permonth" || f === "twice-per-month") return 24;
    if (f === "monthly") return 12;

    return 26;
  }

  // ======================================================
  // ⭐ MAIN PAYROLL CALCULATION
  // ======================================================
  calculatePayroll(
    uiData: { rows: any[] },
    toggleFlag: boolean,
    frequency: string
  ) {
    console.log(`➡ APPLY COMMISSION TOGGLE LOGIC: ${toggleFlag}`);

    const results: any[] = [];

    for (const row of uiData.rows) {
      const isSalaried = row.PayRateCell.toLowerCase().includes("salary");

      let commission = this.parseMoney(row.Commission);
      const tips = this.parseMoney(row.Tips);
      const uiGross = this.parseMoney(row.GrossPay);

      const uiWages = this.parseMoney(row.WagesUI);
      const uiOT = this.parseMoney(row.OTWagesUI);
      const uiDOT = this.parseMoney(row.DOTPayUI);
      const uiPTO = this.parseMoney(row.PTOWagesUI);
      const uiAdditional = this.parseMoney(row.AdditionalEarnings);

      let regularPay = 0;
      let otPay = 0;
      let dotPay = 0;
      let ptoPay = 0;

      // ==================================================
      // 🟦 SALARIED EMPLOYEE (UNCHANGED)
      // ==================================================
      if (isSalaried) {
        const annualSalary = this.extractPayRate(row.PayRateCell);
        const periods = this.getSalaryPeriods(frequency);

        const salaryPerPeriod = this.round2(annualSalary / periods);

        const ptoHours = this.extractHours(row.PTOCell);
        const hourlyRate = annualSalary / 2080;

        ptoPay = this.round2(ptoHours * hourlyRate);

        // PTO reduces wages
        regularPay = this.round2(salaryPerPeriod - ptoPay);

        otPay = 0;
        dotPay = 0;
      }

      // ==================================================
      // 🟩 HOURLY EMPLOYEE (PTO LOGIC)
      // ==================================================
      else {
        const payRate = this.extractPayRate(row.PayRateCell);
        const hours = this.extractHours(row.PayRateCell);

        const otRate = this.extractPayRate(row.OTRateCell);
        const otHours = this.extractHours(row.OTRateCell);

        const dotRate = this.extractPayRate(row.DOTRateCell);
        const dotHours = this.extractHours(row.DOTRateCell);

        const ptoHours = this.extractHours(row.PTOCell);

        regularPay = this.round2(payRate * hours);
        otPay = this.round2(otRate * otHours);

        const dotVisible = row.DOTPayUI !== "" && row.DOTPayUI !== undefined;
        dotPay = dotVisible ? this.round2(dotRate * dotHours) : 0;

        ptoPay = this.round2(payRate * ptoHours);

        const hourlyTotal = regularPay + otPay + dotPay;
        const isPTOPaidForAll = row.isPTOPaidForAll === true;

        // ⭐ PTO RULE (Hourly only)
        if (!isPTOPaidForAll && commission > (hourlyTotal + ptoPay)) {
          ptoPay = 0;
        }

        // COMMISSION TOGGLE (UNCHANGED)
        if (toggleFlag === true) {
          if (commission > regularPay) {
            regularPay = 0;
            otPay = 0;
            dotPay = 0;
          } else {
            commission = 0;
          }
        }
      }

      // ==================================================
      // ⭐ FINAL GROSS CALCULATION
      // ==================================================
      const calculated = this.round2(
        regularPay +
        otPay +
        dotPay +
        ptoPay +
        commission +
        tips +
        uiAdditional
      );

      results.push({
        row,
        employee: row.Employee,

        regularPay,
        otPay,
        dotPay,
        ptoPay,
        commission,
        tips,

        calculated,
        uiGross,
        diff: this.round2(uiGross - calculated),

        uiWages,
        uiOT,
        uiDOT,
        uiPTO,
      });
    }

    return results;
  }

  // =====================================================
  // 📊 TABLE OUTPUT (FULL – RESTORED)
  // =====================================================
  async compareResults(
    uiData: any,
    calculated: any[],
    popupGross?: Record<string, number>
  ) {

    // -------------------------------------------------------------
    // 📊 TABLE 1 — UI Payroll Data
    // -------------------------------------------------------------
    console.log("\n📊 TABLE 1: UI Payroll Data (with UI Wages)");
    console.table(
      Object.fromEntries(
        calculated.map((r, i) => [
          i + 1,
          {
            Employee: r.employee,
            "Pay Rate": r.row.PayRateCell,
            "UI Wages": this.round2(r.uiWages),
            "UI OT Wages": this.round2(r.uiOT),
            "UI DOT Pay": this.round2(r.uiDOT),
            "UI PTO Wages": this.round2(r.uiPTO),
            Commission: this.parseMoney(r.row.Commission),
            Tips: this.round2(r.tips),
            "UI Gross": this.round2(r.uiGross),
          },
        ])
      )
    );

    // -------------------------------------------------------------
    // ⚙️ TABLE 2 — Calculated Payroll Data
    // -------------------------------------------------------------
    console.log("\n⚙️ TABLE 2: Calculated Payroll Data");
    console.table(
      Object.fromEntries(
        calculated.map((r, i) => [
          i + 1,
          {
            Employee: r.employee,
            Wages: this.round2(r.regularPay),
            "OT Wages": this.round2(r.otPay),
            "DOT Pay": this.round2(r.dotPay),
            "PTO Wages": this.round2(r.ptoPay),
            Commission: this.round2(r.commission),
            Tips: this.round2(r.tips),
            "Calculated Gross Pay": this.round2(r.calculated),
          },
        ])
      )
    );

    // -------------------------------------------------------------
    // 🔍 TABLE 3 — UI vs Calculated Comparison
    // -------------------------------------------------------------
    console.log("\n🔍 TABLE 3: Comparison (UI vs Calculated)");
    console.table(
      Object.fromEntries(
        calculated.map((r, i) => [
          i + 1,
          {
            Employee: r.employee,
            "UI Gross Pay": this.round2(r.uiGross),
            "Calculated Gross Pay": this.round2(r.calculated),
            Difference: this.round2(r.uiGross - r.calculated),
            Status:
              Math.abs(r.uiGross - r.calculated) <= 0.01
                ? "MATCH ✅"
                : "MISMATCH ❌",
          },
        ])
      )
    );

    // -------------------------------------------------------------
    // ⭐ TABLE 4 — UI vs Calculated vs Popup
    // -------------------------------------------------------------
    if (popupGross) {
      console.log("\n📊 TABLE 4: UI Gross vs Calculated vs Review and Submit Gross");

      console.table(
        Object.fromEntries(
          calculated.map((r, i) => {
            const emp = r.employee;
            const ui = this.round2(r.uiGross);
            const calc = this.round2(r.calculated);
            const popup = this.round2(popupGross[emp] || 0);

            const status =
              Math.abs(ui - calc) <= 0.01 &&
                Math.abs(calc - popup) <= 0.01
                ? "MATCH ✅"
                : "MISMATCH ❌";

            return [
              i + 1,
              {
                Employee: emp,
                "UI Gross": ui,
                "Calculated Gross": calc,
                "Review and Submit": popup,
                Status: status,
              },
            ];
          })
        )
      );
    }
  }
}
