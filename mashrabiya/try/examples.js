/* Questions for the Pagila demo, with plans written by hand. The page uses the plans only where no AI is available. */
const PAGILA_TODAY = "2026-07-31";   // the data ends in July 2026, so the demo treats this as today
const PAGILA_DEFINITIONS = [
  { name: "Active customer", also: ["العميل النشط", "العملاء النشطين", "العملاء النشطون", "regular customer"], meaning: "A customer who rented at least one film in the last 90 days.", record: "Customer", where: [{ op: "has", record: "Rental", link: "customer", where: [{ path: "date", op: ">=", value: "today-90" }] }] },
  { name: "Late return", also: ["الإرجاع المتأخر"], meaning: "A rental that was brought back after more days than the film may be kept.", record: "Rental", where: [{ path: "returnDate - date", op: ">", value: { path: "inventory.film.rentalDuration" } }] },
  { name: "Late return rate", also: ["نسبة الإرجاع المتأخر"], meaning: "Late returns as a percentage of all rentals that were brought back.", record: "Rental", agg: "count", path: "*", where: [{ op: "is", definition: "Late return" }], per: { agg: "count", path: "*", where: [{ path: "returnDate", op: "not empty" }] }, percent: true }
];
const who = ["customer.firstName", "customer.lastName"], PAGILA_QUESTIONS = [
  { q: "Which 5 customers spent the most?", plan: { find: "Payment", show: [...who.map(path => ({ path })), { path: "amount", agg: "sum" }], groupBy: who, orderBy: { path: "amount", agg: "sum", dir: "desc" }, limit: 5, title: "Top 5 customers by spending" } },
  { q: "How much did Peggy Myers pay in total?", plan: { find: "Payment", show: [{ path: "amount", agg: "sum" }], where: [{ path: "customer.lastName", op: "=", value: "<CUSTOMER_1>" }], title: "Total paid by <CUSTOMER_1>" } },
  { q: "Who is the customer in Abha?", plan: { find: "Customer", show: [{ path: "firstName" }, { path: "lastName" }], where: [{ path: "address.city.city", op: "=", value: "<CITY_1>" }], title: "Customer in <CITY_1>" } },
  { q: "Which film category brings in the most money?", plan: { find: "Payment", show: [{ path: "rental.inventory.film.category.name" }, { path: "amount", agg: "sum" }], groupBy: ["rental.inventory.film.category.name"], orderBy: { path: "amount", agg: "sum", dir: "desc" }, limit: 3, title: "Top film categories by payments" } },
  { q: "كم عدد العملاء في السعودية؟", plan: { find: "Customer", show: [{ path: "*", agg: "count" }], where: [{ path: "address.city.country.country", op: "=", value: "Saudi Arabia" }], title: "عدد العملاء في السعودية" } },
  { q: "How many films were never rented?", plan: { find: "Film", show: [{ path: "*", agg: "count" }], where: [{ op: "has no", record: "Rental", link: "inventory.film" }], title: "Films never rented" } },
  { q: "How many active customers do we have?", needs: "Active customer", plan: { find: "Customer", show: [{ path: "*", agg: "count" }], where: [{ op: "is", definition: "Active customer" }], title: "Active customers" } },
  { q: "What is our late return rate by film category?", needs: "Late return rate", plan: { find: "Rental", show: [{ path: "inventory.film.category.name" }, { measure: "Late return rate" }], groupBy: ["inventory.film.category.name"], orderBy: { measure: "Late return rate", dir: "desc" }, limit: 5, title: "Late return rate by category" } }
];
if (typeof module !== "undefined") module.exports = { PAGILA_TODAY, PAGILA_DEFINITIONS, PAGILA_QUESTIONS };
