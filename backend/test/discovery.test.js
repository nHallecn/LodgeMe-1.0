const { test } = require("node:test");
const assert = require("node:assert/strict");
const { discoveryFilters } = require("../src/utils/discovery");
test("date discovery uses the same half-open overlap as booking", () => {
 const result = discoveryFilters({startDate:"2027-01-01",endDate:"2027-02-01",minPrice:"50000",capacity:"2"});
 assert.deepEqual(result.params,[50000,2,"2027-02-01","2027-02-01","2027-01-01"]);
 assert.match(result.clauses.join(" "), /b.startDate < \?.+b.endDate > \?/);
});
test("open-ended searches check all subsequent active rentals", () => {
 assert.deepEqual(discoveryFilters({startDate:"2027-01-01"}).params,[null,null,"2027-01-01"]);
});
test("invalid filters are rejected", () => {
 for (const input of [{minPrice:"abc"},{minPrice:10,maxPrice:1},{capacity:0},{startDate:"2027-02-01",endDate:"2027-01-01"},{endDate:"2027-01-01"},{roomType:"invalid"}]) assert.throws(()=>discoveryFilters(input));
});
