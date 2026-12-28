import { assertFails, assertSucceeds, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import {
  collection, deleteDoc, deleteField, doc, type Firestore, getDoc, getDocs, serverTimestamp, setDoc, updateDoc, writeBatch,
} from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { CODE, omgeving, schoon } from './hulp'

let t: RulesTestEnvironment
let db: Firestore
beforeAll(async () => {
  t = await omgeving()
  db = t.unauthenticatedContext().firestore() as unknown as Firestore
})
beforeEach(() => schoon(t))
afterAll(() => t.cleanup())

const FOUT_CODE = 'x'.repeat(32)
const bij = (pad: string, code = CODE) => doc(db, `families/${code}/${pad}`)
const boeking = { van: '2027-07-09', tot: '2027-07-13', naam: 'Gast A', soort: 'definitief' }
const agenda = (b: object, id = 'aaaaaaaa') => ({ boekingen: { [id]: b }, laatste: id })
const briefje = () => ({ soort: 'letop', tekst: 'Kachel', naam: 'Gast B', datum: '2027-07-01', op: serverTimestamp() })
const JPG = 'data:image/jpeg;base64,AAAA'
const bericht = () => ({ naam: 'Gast', zin: 'Mooi', datum: '2027-07-01', klein: JPG, b: 4, h: 3, op: serverTimestamp() })
const lijstjes = { aankomst: ['a1 Water aan'], vertrek: [], wel: ['b1 Dit wel'], niet: [] }

describe('de familiecode', () => {
  it('laat zien of een code klopt, meer niet', async () => {
    await assertSucceeds(getDoc(doc(db, 'families', CODE)))
    await assertFails(getDoc(doc(db, 'families', FOUT_CODE)))
    await assertFails(getDocs(collection(db, 'families')))
  })
  it('kan niet worden gemaakt, veranderd of gewist', async () => {
    await assertFails(setDoc(doc(db, 'families', FOUT_CODE), { naam: 'x' }))
    await assertFails(updateDoc(doc(db, 'families', CODE), { naam: 'x' }))
    await assertFails(deleteDoc(doc(db, 'families', CODE)))
  })
  it('is overal nodig', async () => {
    for (const p of ['agenda/2027', 'inhoud/caravan', 'post/p1', 'gastenboek/g1', 'fotos/g1']) {
      await assertFails(getDoc(bij(p, FOUT_CODE)))
      await assertSucceeds(getDoc(bij(p)))
    }
    await assertFails(getDocs(collection(db, `families/${FOUT_CODE}/post`)))
    await assertFails(getDocs(collection(db, `families/${FOUT_CODE}/gastenboek`)))
    await assertFails(setDoc(bij('agenda/2027', FOUT_CODE), agenda(boeking)))
    await assertFails(setDoc(bij('post/p1', FOUT_CODE), briefje()))
    await assertFails(setDoc(bij('inhoud/caravan', FOUT_CODE), lijstjes))
  })
  it('geeft geen toegang tot iets anders', async () => {
    await assertFails(getDoc(doc(db, 'anders/x')))
    await assertFails(setDoc(bij('anders/x'), { a: 1 }))
    await assertFails(setDoc(bij('inhoud/anders'), lijstjes))
  })
})

describe('boekingen', () => {
  it('eerste, volgende, aanpassen en verwijderen', async () => {
    const a = bij('agenda/2027')
    await assertSucceeds(setDoc(a, agenda(boeking)))
    const optie = { ...boeking, van: '2027-07-13', tot: '2027-07-15', soort: 'optie', optieSinds: '2027-07-01' }
    await assertSucceeds(updateDoc(a, { 'boekingen.bbbbbbbb': optie, laatste: 'bbbbbbbb' }))
    await assertSucceeds(updateDoc(a, { 'boekingen.aaaaaaaa': { ...boeking, verwijderdOp: '2027-07-01' }, laatste: 'aaaaaaaa' }))
    expect(Object.keys((await getDoc(a)).data()!.boekingen).sort()).toEqual(['aaaaaaaa', 'bbbbbbbb'])
  })
  it('weigert wat niet klopt', async () => {
    const fout: object[] = [
      { ...boeking, naam: '' }, { ...boeking, naam: 'x'.repeat(41) }, { ...boeking, naam: 5 }, { ...boeking, extra: 1 },
      { ...boeking, tot: '2027-07-09' }, { ...boeking, van: '2027-07-40' }, { ...boeking, van: 'morgen' }, { ...boeking, soort: 'misschien' },
      { ...boeking, soort: 'optie' }, { ...boeking, optieSinds: '2027-07-01' }, { ...boeking, van: '2026-07-01' },
      { ...boeking, verwijderdOp: true }, { van: boeking.van, tot: boeking.tot, naam: 'x' },
    ]
    for (const b of fout) await assertFails(setDoc(bij('agenda/2027'), agenda(b)))
    await assertFails(setDoc(bij('agenda/2028'), agenda(boeking)))
    await assertFails(setDoc(bij('agenda/2027'), { ...agenda(boeking), extra: 1 }))
    await assertFails(setDoc(bij('agenda/2027'), { boekingen: {}, laatste: 'aaaaaaaa' }))
  })
  it('laat nooit de hele agenda of ongemerkt een andere boeking wissen', async () => {
    const a = bij('agenda/2027')
    await setDoc(a, agenda(boeking))
    await updateDoc(a, { 'boekingen.bbbbbbbb': { ...boeking, van: '2027-08-01', tot: '2027-08-03' }, laatste: 'bbbbbbbb' })
    await assertFails(deleteDoc(a))
    await assertFails(setDoc(a, agenda(boeking)))
    await assertFails(updateDoc(a, { 'boekingen.bbbbbbbb': deleteField(), laatste: 'aaaaaaaa' }))
    await assertFails(updateDoc(a, { 'boekingen.bbbbbbbb': { ...boeking, naam: 'Kaper' }, laatste: 'aaaaaaaa' }))
    await assertFails(updateDoc(a, {
      'boekingen.aaaaaaaa': { ...boeking, naam: 'X' }, 'boekingen.bbbbbbbb': { ...boeking, naam: 'Y' }, laatste: 'aaaaaaaa',
    }))
  })
})

describe('flessenpost', () => {
  it('schrijven, afvinken en terughalen', async () => {
    const p = bij('post/p1')
    await assertSucceeds(setDoc(p, briefje()))
    await assertSucceeds(updateDoc(p, { afOp: '2027-07-02' }))
    await assertSucceeds(updateDoc(p, { afOp: deleteField() }))
    await assertSucceeds(getDocs(collection(db, `families/${CODE}/post`)))
  })
  it('kan niet worden herschreven of gewist', async () => {
    const p = bij('post/p1')
    await setDoc(p, briefje())
    await assertFails(updateDoc(p, { tekst: 'Anders' }))
    await assertFails(updateDoc(p, { afOp: 'ja' }))
    await assertFails(deleteDoc(p))
  })
  it('weigert wat niet klopt', async () => {
    for (const f of [{ tekst: '' }, { tekst: 'x'.repeat(141) }, { naam: 'x'.repeat(41) }, { soort: 'reclame' }, { datum: 'nu' }, { extra: 1 }, { op: new Date(0) }])
      await assertFails(setDoc(bij('post/p1'), { ...briefje(), ...f }))
  })
})

describe('gastenboek', () => {
  const samen = (b: object, f: object, id = 'g1') => writeBatch(db).set(bij(`gastenboek/${id}`), b).set(bij(`fotos/${id}`), f).commit()
  it('bericht en foto horen bij elkaar', async () => {
    await assertSucceeds(samen(bericht(), { groot: JPG }))
    await assertFails(setDoc(bij('gastenboek/g2'), bericht()))
    await assertFails(setDoc(bij('fotos/g2'), { groot: JPG }))
    await assertFails(getDocs(collection(db, `families/${CODE}/fotos`)))
  })
  it('neemt een foto van 300 kB aan, en niets wat te groot of geen foto is', async () => {
    const lang = (n: number) => JPG + 'A'.repeat(n)
    await assertSucceeds(samen({ ...bericht(), klein: lang(80_000) }, { groot: lang(400_000) }))
    await assertFails(samen({ ...bericht(), klein: lang(200_000) }, { groot: JPG }, 'g2'))
    await assertFails(samen(bericht(), { groot: lang(900_000) }, 'g3'))
    await assertFails(samen(bericht(), { groot: 'data:text/html;base64,AAAA' }, 'g4'))
    await assertFails(samen({ ...bericht(), klein: 'https://voorbeeld.nl/volg-mij.jpg' }, { groot: JPG }, 'g5'))
    await assertFails(samen({ ...bericht(), zin: '' }, { groot: JPG }, 'g6'))
    await assertFails(samen({ ...bericht(), h: 0 }, { groot: JPG }, 'g7'))
  })
  it('kan niet worden veranderd of gewist', async () => {
    await samen(bericht(), { groot: JPG })
    await assertFails(updateDoc(bij('gastenboek/g1'), { zin: 'Anders' }))
    await assertFails(deleteDoc(bij('gastenboek/g1')))
    await assertFails(deleteDoc(bij('fotos/g1')))
  })
})

describe('lijstjes', () => {
  it('zijn aan te passen, ook als ze leeg of vol zijn', async () => {
    await assertSucceeds(setDoc(bij('inhoud/caravan'), lijstjes))
    const vol = Array.from({ length: 30 }, (_, i) => `${'a'.repeat(24)}${i} ${'x'.repeat(140)}`)
    await assertSucceeds(setDoc(bij('inhoud/caravan'), { aankomst: vol, vertrek: vol, wel: vol, niet: vol }))
  })
  it('weigert wat niet klopt', async () => {
    await assertFails(setDoc(bij('inhoud/caravan'), { ...lijstjes, wel: Array(31).fill('a b') }))
    await assertFails(setDoc(bij('inhoud/caravan'), { ...lijstjes, wel: ['a ' + 'x'.repeat(6000)] }))
    await assertFails(setDoc(bij('inhoud/caravan'), { ...lijstjes, wel: 'tekst' }))
    await assertFails(setDoc(bij('inhoud/caravan'), { ...lijstjes, extra: [] }))
    await assertFails(deleteDoc(bij('inhoud/caravan')))
  })
})
