
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { 
  getFirestore, doc, getDoc, updateDoc, collection, addDoc, onSnapshot 
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDim9k5CHfNythq6ORypN_RfwyLNMuxVLs",
  authDomain: "sign-2fd98.firebaseapp.com",
  projectId: "sign-2fd98",
  storageBucket: "sign-2fd98.appspot.com",
  messagingSenderId: "548682903618",
  appId: "1:548682903618:web:0f0ca286f902c7fbacfddb"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let user;

onAuthStateChanged(auth, async(u)=>{
 if(!u) return location.href = "login.html";
 user = u;
 loadBalance();
 loadHistory();
});

// LOAD BALANCE
async function loadBalance(){
 const ref = doc(db, "users", user.uid);
 const snap = await getDoc(ref);
 if(snap.exists()){
   const bal = snap.data().balance || 0;
   document.getElementById("balance").textContent = "₦" + bal.toLocaleString();
 }
}

// HANDLE WITHDRAWAL
document.getElementById("withdrawForm").addEventListener("submit", async(e)=>{
 e.preventDefault();

 const amount = Number(document.getElementById("amount").value);
 if(amount < 1000 || amount > 2000){
   alert("Amount must be between ₦1000 and ₦2000");
   return;
 }

 const userRef = doc(db, "users", user.uid);
 const snap = await getDoc(userRef);

 if(!snap.exists()) return alert("User not found");

 let balance = snap.data().balance || 0;

 if(balance < amount){
   alert("Insufficient balance!");
   return;
 }

 // DEDUCT FROM BALANCE
 await updateDoc(userRef,{
   balance: balance - amount
 });

 // SAVE HISTORY
 await addDoc(collection(db, "users", user.uid, "withdrawals"),{
   amount,
   timestamp: Date.now(),
   status: "pending"
 });

 alert("Withdrawal Submitted! It will be processed.");

 e.target.submit();
});

// LOAD HISTORY
function loadHistory(){
 const ref = collection(db, "users", user.uid, "withdrawals");
 onSnapshot(ref, (snap)=>{
   let box = document.getElementById("history");
   box.innerHTML = "";

   snap.forEach(docSnap=>{
     const w = docSnap.data();

     // auto-change pending → success after 3hrs
     const threeHours = 3 * 60 * 60 * 1000;
     if(w.status === "pending" && Date.now() - w.timestamp >= threeHours){
       updateDoc(doc(db, "users", user.uid, "withdrawals", docSnap.id), {
         status: "successful"
       });
       w.status = "successful";
     }

     box.innerHTML += `
       <div class="history-item">
         Amount: ₦${w.amount}<br>
         Status: <b style="color:${w.status==='pending' ? 'yellow' : '#b8ff00'}">${w.status}</b><br>
         ${new Date(w.timestamp).toLocaleString()}
       </div>
     `;
   });
 });
}

