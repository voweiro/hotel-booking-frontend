import { db } from "./firebase.js";
import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  orderBy,
  doc,
  getDoc,
  deleteDoc,
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

export const addLog = async (logData) => {
  try {
    const docRef = await addDoc(collection(db, "hotel-bookings"), logData);
    console.log("Document written with ID: ", docRef.id);
  } catch (e) {
    console.error("Error adding document: ", e);
  }
};
export const readEntries = async () => {
  const logs = [];
  try {
    const records = await getDocs(collection(db, "hotel-bookings"));
    records.forEach((doc) => {
      logs.push(doc.data());
    });
  } catch (e) {
    console.error("Error getting documents: ", e);
  }
  return logs;
};
export const readUserEntries = async (uid) => {
  const logs = [];
  try {
    const q = query(collection(db, "hotel-bookings"), where("userId", "==", uid));
    const records = await getDocs(q);
    records.forEach((doc) => {
      logs.push(doc.data());
    });
  } catch (e) {
    console.error("Error getting documents: ", e);
  }
  return logs;
};
export const readEntryById = async (id) => {
  try {
    const snap = await getDoc(doc(db, "hotel-bookings", id));
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
  } catch (e) {
    console.error("Error getting document: ", e);
    return null;
  }
};
export const deleteEntryById = async (id) => {
  try {
    await deleteDoc(doc(db, "hotel-bookings", id));
    return true;
  } catch (e) {
    console.error("Error deleting document: ", e);
    throw e;
  }
};
