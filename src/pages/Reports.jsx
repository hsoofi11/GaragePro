import "./Dashboard.css";
import "./Appointments.css";

import {LastMonthAppointments,
        MostCommonModels,
        FrequentlyReplacedParts,
        RepairsByVehicleAge,
        RepairsByOdometer,
        CommonRepairs,
        AppointmentCostSummary,
 } from "./ReportComponents";

function Reports () {

    return (
    <section className="page-content">

      <div className="page-title-row">
        <div>
          <h1>GaragePro Reports</h1>
          <p className="page-intro">
            This months reports and analytics.
          </p>
        </div>
      </div>


    <LastMonthAppointments />
    <MostCommonModels />
    <FrequentlyReplacedParts />
    <RepairsByVehicleAge />
    <RepairsByOdometer />
    <CommonRepairs />
    <AppointmentCostSummary />

    </section>
    )

}

export default Reports
