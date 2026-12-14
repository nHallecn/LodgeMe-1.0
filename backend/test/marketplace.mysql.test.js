const {test}=require("node:test");
const assert=require("node:assert/strict");
test("marketplace MySQL integration", {skip:process.env.RUN_MYSQL_INTEGRATION!=="1"}, async()=>{
 const pool=require("../src/config/db");
 const Property=require("../src/models/Property");
 const Room=require("../src/models/Room");
 const Booking=require("../src/models/Booking");
 const Review=require("../src/models/Review");
 const {randomUUID}=require("node:crypto");
 const suffix=randomUUID();
 try {
  async function user(role) { const [r]=await pool.execute("INSERT INTO users(openId,name,email,password,role) VALUES(?,?,?,?,?)",[randomUUID(),role,randomUUID()+"@test.invalid","not-a-real-password",role]); return r.insertId; }
  const host=await user("landlord"),guest=await user("tenant"),other=await user("tenant");
  const property=await Property.create(host,"Integration home "+suffix,"Yaounde","Test",null,null,"Test",0,[],[]);
  const a=await Room.create(property,"A","studio",2,50000,10000,true,null,[]);
  await Room.create(property,"B","apartment",4,90000,0,true,null,[]);
  assert.equal((await Property.findAll({search:suffix,minPrice:"40000",maxPrice:"60000",capacity:"4"})).length,0,"all filters must match one room");
  const matches=await Property.findAll({search:suffix,maxPrice:"60000",capacity:"2",roomType:"studio",view:"card"});
  assert.equal(matches.length,1);
  assert.deepEqual(matches[0].matchingRooms.map(r=>r.id),[a]);
  const booking=await Booking.create(guest,a,"2090-01-01","2090-02-01");
  const duplicate=await Booking.create(guest,a,"2090-01-01","2090-02-01");
  assert.equal(duplicate,booking);
  const competing=await Booking.create(other,a,"2090-01-10","2090-02-10");
  const results=await Promise.allSettled([Booking.updateStatus(booking,"active"),Booking.updateStatus(competing,"active")]);
  assert.equal(results.filter(x=>x.status==="fulfilled").length,1,"only one overlapping booking may activate");
  assert.equal((await Room.availability(a,"2090-01-15","2090-01-20")).available,false);
  assert.equal((await Room.availability(a,"2090-02-10",null)).available,true);
  assert.equal((await Property.findAll({search:suffix,roomType:"studio",startDate:"2090-01-15",endDate:"2090-01-20"})).length,0);
  const winner=results[0].status==="fulfilled"?booking:competing;
  const winnerGuest=results[0].status==="fulfilled"?guest:other;
  const loserGuest=winnerGuest===guest?other:guest;
  await assert.rejects(Review.create(property,winnerGuest,5,"Before completion"),e=>e.statusCode===403);
  await assert.rejects(Booking.updateStatus(winner,"completed"),e=>e.statusCode===409);
  const [historical]=await pool.execute("INSERT INTO bookings (guestId,roomId,startDate,endDate,status) VALUES (?,?,?,?,?)",[winnerGuest,a,"2020-01-01","2020-02-01","active"]);
  await Booking.updateStatus(historical.insertId,"completed");
  await assert.rejects(Review.create(property,loserGuest,5,"No completed stay"),e=>e.statusCode===403);
  await Review.create(property,winnerGuest,5,"Completed rental");
  await assert.rejects(Review.create(property,winnerGuest,4,"Duplicate"),e=>e.statusCode===409);
  const reviewed=await Property.findById(property);
  assert.equal(reviewed.reviewCount,1);
  assert.equal(reviewed.averageRating,5);
  assert.equal((await Review.list(property)).length,1);
 }finally{await pool.end();}
});
