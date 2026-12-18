import { useState, useEffect } from "react";
import { getData, formatDate, formatMoney, formatStatus } from '../utils.js';

export function LastMonthAppointments() {

    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // retreives the records of last months appointments in the backend
    useEffect(() => {
        async function fetchAppointments() {
            try {
                const data = await getData("/api/appointments");
                setAppointments(data);
            } catch {
                setError("Failed to load appointments");
            } finally {
                setLoading(false);
            }
        }

        fetchAppointments();
    }, []);

    // Getting the date 30 days ago
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // Keeping only the appointments from the last 30 days
    const lastMonth = appointments.filter((appointment) => {
        return new Date(appointment.appointment_date) >= thirtyDaysAgo;
    });

    return (
        <>
        <h3>Last Months Appointments</h3>
        {/*Error message if the data from the database doesn't load*/}
        {error && <p className="error-message">{error}</p>}

    {/*A loading message for when the data is being collected from the database*/}
    {loading ? (
    <p>Loading appointments...</p>
    ) : (
    <div className="dashboard-cards">
        {lastMonth.map((appointment) => (
           <article className="dashboard-card" key={appointment.id}>
                <span>Customer</span>
                <strong>{appointment.customer.full_name}</strong>
                <span>Vehicle: {appointment.vehicle.registration}</span>
                <span>Date: {formatDate(appointment.appointment_date)}</span>
                <span>Status: {formatStatus(appointment.status)}</span>
            </article>
        ))}
    </div>
    )}
        </>
    );
}

export function MostCommonModels () {
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // retreives the records of the most common vehicles in the backend
    useEffect(() => {
        async function fetchVehicles() {
            try {
                const data = await getData("/api/vehicles");
                setVehicles(data);
            } catch {
                setError("Failed to load vehicles");
            } finally {
                setLoading(false);
            }
        }

        fetchVehicles();
    }, []);

    // Empty Object
    const counts = {};

    // Loop
    vehicles.forEach((vehicle) => {
        // Getting the make and model
        const model = `${vehicle.make} ${vehicle.model}`;
        // Counting the total of each model
        counts[model] = (counts[model] || 0) + 1;
    });

    const topModels = Object.entries(counts)
        // Sort from highest to lowest
        .sort((a, b) => b[1] - a[1])
        // Keeps the three with the highest models
        .slice(0, 3);

    return (
        <>
            <h3>Top 3 Most Common Vehicle Models</h3>
            {/*Error message if the data from the database doesn't load*/}
            {error && <p className="error-message">{error}</p>}

            {/*A loading message for when the data is being collected from the database*/}
            {loading ? (
            <p>Loading vehicle models...</p>
            ) : (
            <div className="dashboard-cards">
                {topModels.map(([model, count], index) => (
                    <article className="dashboard-card" key={model}>
                        <span>Rank</span>
                        <strong>#{index + 1}</strong>
                        <span>Vehicle Model</span>
                        <strong>{model}</strong>
                        <span>Number Registered</span>
                        <strong>{count}</strong>
                    </article>
                ))}
            </div>
            )}
        </>
    );
}

export function FrequentlyReplacedParts () {

    const [parts, setParts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // retreives the records of parts that get replaced frequently in the backend
    useEffect(() => {
        async function fetchParts() {
            try {
                const data = await getData("/api/parts");
                setParts(data);
            } catch {
                setError("Failed to load parts");
            } finally {
                setLoading(false);
            }
        }

        fetchParts();
    }, []);

    // Empty Object
    const counts = {};

    // Loop
    parts.forEach((part) => {
        // Getting the part name
        const partName = part.name;

        // Counting the total of each part
        counts[partName] = (counts[partName] || 0) + 1;
    });

    const topParts = Object.entries(counts)
        // Sort from highest to lowest
        .sort((a, b) => b[1] - a[1])
        // Keep the three most common parts
        .slice(0, 3);

    return (
        <>
            <h3>Top 3 Most Frequently Replaced Parts</h3>
            {/*Error message if the data from the database doesn't load*/}
            {error && <p className="error-message">{error}</p>}

            {/*A loading message for when the data is being collected from the database*/}
            {loading ? (
            <p>Loading parts...</p>
            ) : (
            <div className="dashboard-cards">
                {topParts.map(([partName, count], index) => (
                    <article className="dashboard-card" key={partName}>
                        <span>Rank</span>
                        <strong>#{index + 1}</strong>
                        <span>Part Name</span>
                        <strong>{partName}</strong>
                        <span>Times Replaced</span>
                        <strong>{count}</strong>
                    </article>
                ))}
            </div>
            )}
        </>
    );

}

export function RepairsByVehicleAge () {

    const [appointments, setAppointments] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // retreives the records of the repairs of cars by their age in the backend
    useEffect(() => {
        async function fetchData() {
            try {
                setAppointments(await getData("/api/appointments"));
                setVehicles(await getData("/api/vehicles"));
            } catch {
                setError("Failed to load repairs");
            } finally {
                setLoading(false);
            }
        }

        fetchData();
    }, []);

    // Object with each age group starting at 0
    const counts = { "0-3 years": 0, "4-7 years": 0, "8-12 years": 0, "13+ years": 0 };
    const currentYear = new Date().getFullYear();

    // Loop
    appointments.forEach((appointment) => {
        // Skipping cancelled appointments
        if (appointment.status === "cancelled") return;

        // Finding the vehicle for this appointment
        const vehicle = vehicles.find((v) => v.id === appointment.vehicle_id);
        if (!vehicle) return;

        // Working out which age group the vehicle is in
        const age = currentYear - vehicle.year_of_manufacture;
        let ageGroup;
        if (age <= 3) ageGroup = "0-3 years";
        else if (age <= 7) ageGroup = "4-7 years";
        else if (age <= 12) ageGroup = "8-12 years";
        else ageGroup = "13+ years";

        // Counting the total for each age group
        counts[ageGroup] = counts[ageGroup] + 1;
    });

    return (
        <>
            <h3>Repairs by Vehicle Age</h3>
            {/*Error message if the data from the database doesn't load*/}
            {error && <p className="error-message">{error}</p>}

            {/*A loading message for when the data is being collected from the database*/}
            {loading ? (
            <p>Loading repairs...</p>
            ) : (
            <div className="dashboard-cards">
                {Object.entries(counts).map(([ageGroup, count]) => (
                    <article className="dashboard-card" key={ageGroup}>
                        <span>Vehicle Age</span>
                        <strong>{ageGroup}</strong>
                        <span>Repairs</span>
                        <strong>{count}</strong>
                    </article>
                ))}
            </div>
            )}
        </>
    );
}

export function RepairsByOdometer () {

    const [appointments, setAppointments] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    
    // retreives the records of the repairs by their odometer reading in the backend
    useEffect(() => {
        async function fetchData() {
            try {
                setAppointments(await getData("/api/appointments"));
                setVehicles(await getData("/api/vehicles"));
            } catch {
                setError("Failed to load repairs");
            } finally {
                setLoading(false);
            }
        }

        fetchData();
    }, []);

    // Object with each mileage group starting at 0
    const counts = { "Under 30,000": 0, "30,000-59,999": 0, "60,000-99,999": 0, "100,000+": 0 };

    // Loop
    appointments.forEach((appointment) => {
        // Skipping cancelled appointments
        if (appointment.status === "cancelled") return;

        // Finding the vehicle for this appointment
        const vehicle = vehicles.find((v) => v.id === appointment.vehicle_id);
        if (!vehicle) return;

        // Working out which mileage group the vehicle is in
        const miles = vehicle.current_odometer;
        let mileageGroup;
        if (miles < 30000) mileageGroup = "Under 30,000";
        else if (miles < 60000) mileageGroup = "30,000-59,999";
        else if (miles < 100000) mileageGroup = "60,000-99,999";
        else mileageGroup = "100,000+";

        // Counting the total for each mileage group
        counts[mileageGroup] = counts[mileageGroup] + 1;
    });

    return (
        <>
            <h3>Repairs by Mileage</h3>
            {/*Error message if the data from the database doesn't load*/}
            {error && <p className="error-message">{error}</p>}

            {/*A loading message for when the data is being collected from the database*/}
            {loading ? (
            <p>Loading repairs...</p>
            ) : (
            <div className="dashboard-cards">
                {Object.entries(counts).map(([mileageGroup, count]) => (
                    <article className="dashboard-card" key={mileageGroup}>
                        <span>Odometer</span>
                        <strong>{mileageGroup}</strong>
                        <span>Repairs</span>
                        <strong>{count}</strong>
                    </article>
                ))}
            </div>
            )}
        </>
    );
}

export function CommonRepairs () {

    const [repairs, setRepairs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // retreives the records of common repairs for cars in the backend
    useEffect(() => {
        async function fetchRepairs() {
            try {
                const data = await getData("/api/appointment-services");
                setRepairs(data);
            } catch {
                setError("Failed to load repairs");
            } finally {
                setLoading(false);
            }
        }

        fetchRepairs();
    }, []);

    // Empty Object
    const counts = {};

    // Loop
    repairs.forEach((repair) => {
        // Getting the service name
        const serviceName = repair.service_name;

        // Counting the total of each service
        counts[serviceName] = (counts[serviceName] || 0) + 1;
    });

    const topRepairs = Object.entries(counts)
        // Sort from highest to lowest
        .sort((a, b) => b[1] - a[1])
        // Keep the three most common repairs
        .slice(0, 3);

    return (
        <>
            <h3>Top 3 Most Common Repairs</h3>
            {/*Error message if the data from the database doesn't load*/}
            {error && <p className="error-message">{error}</p>}

            {/*A loading message for when the data is being collected from the database*/}
            {loading ? (
            <p>Loading repairs...</p>
            ) : topRepairs.length === 0 ? (
            <p className="empty-message">No repairs have been recorded yet.</p>
            ) : (
            <div className="dashboard-cards">
                {topRepairs.map(([serviceName, count], index) => (
                    <article className="dashboard-card" key={serviceName}>
                        <span>Rank</span>
                        <strong>#{index + 1}</strong>
                        <span>Repair</span>
                        <strong>{serviceName}</strong>
                        <span>Times Done</span>
                        <strong>{count}</strong>
                    </article>
                ))}
            </div>
            )}
        </>
    );
}

export function AppointmentCostSummary () {

    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // retreives the records of the appointment cost summaries in the backend
    useEffect(() => {
        async function fetchAppointments() {
            try {
                const data = await getData("/api/appointments");
                setAppointments(data);
            } catch {
                setError("Failed to load appointments");
            } finally {
                setLoading(false);
            }
        }

        fetchAppointments();
    }, []);

    // Keeping only the completed appointments
    const completed = appointments.filter((appointment) => appointment.status === "completed");

    // Starting values
    let total = 0;
    let highest = 0;

    // Loop
    completed.forEach((appointment) => {
        const cost = Number(appointment.total_cost);

        // Adding to the total
        total = total + cost;

        // Checking if this is the most expensive so far
        if (cost > highest) highest = cost;
    });

    // Working out the average (checking first so we don't divide by 0)
    const average = completed.length > 0 ? total / completed.length : 0;

    return (
        <>
            <h3>Appointment Cost Summary</h3>
            {/*Error message if the data from the database doesn't load*/}
            {error && <p className="error-message">{error}</p>}

            {/*A loading message for when the data is being collected from the database*/}
            {loading ? (
            <p>Loading costs...</p>
            ) : (
            <div className="dashboard-cards">
                <article className="dashboard-card">
                    <span>Completed Appointments</span>
                    <strong>{completed.length}</strong>
                </article>
                <article className="dashboard-card">
                    <span>Total Value</span>
                    <strong>{formatMoney(total)}</strong>
                </article>
                <article className="dashboard-card">
                    <span>Average Cost</span>
                    <strong>{formatMoney(average)}</strong>
                </article>
                <article className="dashboard-card">
                    <span>Most Expensive Job</span>
                    <strong>{formatMoney(highest)}</strong>
                </article>
            </div>
            )}
        </>
    );
}
