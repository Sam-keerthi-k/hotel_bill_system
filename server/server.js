import 'dotenv/config';import express from 'express';import cors from 'cors';
const {RAZORPAY_KEY_ID:ID,RAZORPAY_KEY_SECRET:SECRET,ALLOWED_ORIGIN='http://localhost:5173',PORT=5000}=process.env;
if(!ID||!SECRET){console.error('Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server/.env');process.exit(1)}
const auth='Basic '+Buffer.from(`${ID}:${SECRET}`).toString('base64');
const rz=async(path,opt={})=>{const r=await fetch('https://api.razorpay.com/v1'+path,{...opt,headers:{Authorization:auth,'Content-Type':'application/json'}});
 const j=await r.json();if(!r.ok)throw new Error(j?.error?.description||'Razorpay error');return j};
const app=express();app.use(cors({origin:ALLOWED_ORIGIN}));app.use(express.json());
const amounts=new Map(); // qr id -> expected paise
app.post('/api/qr',async(req,res)=>{try{
 const {billNo,amount}=req.body;const paise=Math.round(Number(amount)*100);
 if(!/^SUM-\d{8}-\d{3}$/.test(billNo||'')||!(paise>=100))return res.status(400).json({error:'Invalid bill'});
 const q=await rz('/payments/qr_codes',{method:'POST',body:JSON.stringify({type:'upi_qr',name:'Hotel Sumathi',usage:'single_use',fixed_amount:true,payment_amount:paise,description:billNo,close_by:Math.floor(Date.now()/1000)+1800,notes:{billNo}})});
 amounts.set(q.id,paise);res.json({id:q.id,image_url:q.image_url});
}catch(e){console.error(e.message);res.status(502).json({error:e.message})}});
app.get('/api/status/:id',async(req,res)=>{try{
 if(!/^qr_\w+$/.test(req.params.id))return res.status(400).json({error:'Bad id'});
 const j=await rz(`/payments/qr_codes/${req.params.id}/payments`);
 const p=(j.items||[]).find(x=>['captured','authorized'].includes(x.status)&&(!amounts.has(req.params.id)||x.amount>=amounts.get(req.params.id)));
 res.json({paid:!!p,paymentId:p?.id});
}catch(e){res.status(502).json({error:e.message})}});
app.listen(PORT,()=>console.log('Payment server on http://localhost:'+PORT));
