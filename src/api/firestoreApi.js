import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore'
import { db } from '../firebase'

// --- USERS ---
export async function fetchUsers() {
  const snap = await getDocs(collection(db, 'users'))
  return snap.docs.map((d) => ({
    id: d.id,
    name: d.data().name || 'Користувач',
    photoUrl: d.data().photoUrl || '',
    createdAt: d.data().createdAt || '',
  }))
}

export async function updateUserProfile(userId, updates) {
  const ref = doc(db, 'users', userId)
  await updateDoc(ref, updates)
  return { id: userId, ...updates }
}

// --- CATEGORIES ---
export async function fetchCategories() {
  const snap = await getDocs(collection(db, 'categories'))
  return snap.docs.map((d) => ({
    id: d.id,
    name: d.data().name || 'Без назви',
    imageUrl: d.data().imageUrl || '',
    ownerId: d.data().ownerId || '',
    allowedEditors: Array.isArray(d.data().allowedEditors) ? d.data().allowedEditors : [],
    createdAt: d.data().createdAt || null,
  }))
}

export async function createCategory({ name, imageUrl, ownerId }) {
  const payload = {
    name: name.trim(),
    imageUrl: imageUrl.trim(),
    ownerId,
    allowedEditors: [ownerId],
    createdAt: serverTimestamp(),
  }
  const ref = await addDoc(collection(db, 'categories'), payload)
  return {
    id: ref.id,
    ...payload,
    createdAt: new Date().toISOString(),
  }
}

export async function updateCategory(categoryId, updates) {
  const ref = doc(db, 'categories', categoryId)
  await updateDoc(ref, updates)
  return { id: categoryId, ...updates }
}

export async function deleteCategory(categoryId) {
  await deleteDoc(doc(db, 'categories', categoryId))
  return categoryId
}

// --- PINS (subcollection: categories/{categoryId}/pins) ---
export async function fetchCategoryPins(categoryId) {
  const snap = await getDocs(collection(db, 'categories', categoryId, 'pins'))
  return snap.docs.map((d) => ({
    id: d.id,
    text: d.data().text || '',
    imageUrl: d.data().imageUrl || '',
    addedBy: d.data().addedBy || '',
    addedAt: d.data().addedAt || null,
  }))
}

export async function createPin(categoryId, { text, imageUrl, addedBy }) {
  const payload = {
    text: text.trim(),
    imageUrl: imageUrl.trim(),
    addedBy,
    addedAt: serverTimestamp(),
  }
  const ref = await addDoc(collection(db, 'categories', categoryId, 'pins'), payload)
  return { id: ref.id, ...payload }
}

export async function updatePin(categoryId, pinId, updates) {
  const ref = doc(db, 'categories', categoryId, 'pins', pinId)
  await updateDoc(ref, updates)
  return { id: pinId, ...updates }
}

export async function deletePin(categoryId, pinId) {
  await deleteDoc(doc(db, 'categories', categoryId, 'pins', pinId))
  return pinId
}

// --- TIER LISTS ---
export async function fetchCategoryTierLists(categoryId) {
  const q = query(collection(db, 'tierLists'), where('categoryId', '==', categoryId))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({
    id: d.id,
    title: d.data().title || 'Мій тір-ліст',
    categoryId: d.data().categoryId,
    userId: d.data().userId,
    tiers: d.data().tiers || { unranked: [], s: [], a: [], b: [], c: [], d: [] },
  }))
}

export async function createTierList({ title, categoryId, userId, unrankedPinIds = [] }) {
  const payload = {
    title: title.trim() || 'Мій тір-ліст',
    categoryId,
    userId,
    tiers: {
      unranked: unrankedPinIds,
      s: [],
      a: [],
      b: [],
      c: [],
      d: [],
    },
  }
  const ref = await addDoc(collection(db, 'tierLists'), payload)
  return { id: ref.id, ...payload }
}

export async function updateTierList(tierListId, updates) {
  const ref = doc(db, 'tierLists', tierListId)
  await updateDoc(ref, updates)
  return { id: tierListId, ...updates }
}

export async function deleteTierList(tierListId) {
  await deleteDoc(doc(db, 'tierLists', tierListId))
  return tierListId
}
