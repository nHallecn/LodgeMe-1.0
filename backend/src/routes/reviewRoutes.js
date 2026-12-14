const express=require("express");
const {protect,authorize}=require("../middleware/authMiddleware");
const Review=require("../models/Review");
const {validId}=require("../middleware/resourceAccess");
const router=express.Router();
router.get("/:propertyId",async(req,res,next)=>{
 try {
  if(!validId(req.params.propertyId)) return res.status(400).json({message:"Invalid property ID"});
  const reviews=await Review.list(req.params.propertyId);
  return res.json(reviews);
 } catch(error){next(error);}
});
router.post("/:propertyId",protect,authorize("tenant"),async(req,res,next)=>{
 try {
  const {rating,comment}=req.body||{};
  if(!validId(req.params.propertyId)||!Number.isInteger(rating)||rating<1||rating>5||(comment!=null&&(typeof comment!=="string"||comment.length>2000))) return res.status(400).json({message:"Rating 1–5 and comment up to 2000 characters required"});
  const reviewId=await Review.create(req.params.propertyId,req.user.id,rating,comment?.trim());
  return res.status(201).json({reviewId});
 } catch(error){next(error);}
});
module.exports=router;
