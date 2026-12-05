import React, { useMemo, useState } from "react";
import QRCode from "react-native-qrcode-svg";
import {
  SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput,
  TouchableOpacity, View, ActivityIndicator
} from "react-native";

const C = {
  navy: "#0B1F3A", blue: "#1769E0", pale: "#F3F6FB", ink: "#17243A",
  muted: "#718096", white: "#FFFFFF", line: "#E3EAF3", green: "#14804A",
  red: "#C0392B", amber: "#A45B00"
};

export default function App() {
  const [apiUrl, setApiUrl] = useState(process.env.EXPO_PUBLIC_API_URL || "");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [registerMode, setRegisterMode] = useState(false);
  const [token, setToken] = useState("");
  const [user, setUser] = useState(null);
  const [departure, setDeparture] = useState("Cotonou");
  const [destination, setDestination] = useState("Parakou");
  const [travelDate, setTravelDate] = useState("");
  const [trips, setTrips] = useState([]);
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [seats, setSeats] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [reservation, setReservation] = useState(null);
  const [myReservations, setMyReservations] = useState([]);
  const [myTickets, setMyTickets] = useState([]);
  const [screen, setScreen] = useState("search");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const baseUrl = useMemo(() => apiUrl.trim().replace(/\/+$/, ""), [apiUrl]);

  async function request(path, options = {}) {
    if (!baseUrl) throw new Error("Saisissez d’abord l’adresse de l’API VYOREA.");
    const response = await fetch(baseUrl + "/v1" + path, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: "Bearer " + token } : {}),
        ...(options.headers || {})
      }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = Array.isArray(data.message) ? data.message.join("\n") : data.message;
      throw new Error(detail || "Erreur serveur (" + response.status + ")");
    }
    return data;
  }

  async function run(action) {
    setBusy(true); setError(""); setMessage("");
    try { await action(); }
    catch (e) { setError(e.message || "Une erreur est survenue."); }
    finally { setBusy(false); }
  }

  async function authenticate() {
    await run(async () => {
      const path = registerMode ? "/auth/register" : "/auth/login";
      const body = registerMode
        ? { fullName: fullName.trim(), email: email.trim(), password, phone: phone.trim() || undefined }
        : { email: email.trim(), password };
      const result = await request(path, { method: "POST", body: JSON.stringify(body) });
      setToken(result.accessToken); setUser(result.user);
      setScreen("search"); setMessage("Bienvenue sur VYOREA, " + result.user.fullName + ".");
    });
  }

  async function searchTrips() {
    await run(async () => {
      if (!departure.trim() || !destination.trim()) throw new Error("Indiquez le départ et la destination.");
      const query = new URLSearchParams({ from: departure.trim(), to: destination.trim() });
      if (travelDate.trim()) query.set("date", travelDate.trim());
      const result = await request("/trips?" + query.toString());
      setTrips(result); setSelectedTrip(null); setSeats([]); setSelectedSeats([]);
      setMessage(result.length ? result.length + " voyage(s) trouvé(s)." : "Aucun voyage trouvé pour ces critères.");
    });
  }

  async function openTrip(trip) {
    await run(async () => {
      const result = await request("/trips/" + trip.id + "/seats");
      setSelectedTrip(trip); setSeats(result); setSelectedSeats([]); setScreen("seats");
    });
  }

  function toggleSeat(number) {
    setSelectedSeats(current => current.includes(number)
      ? current.filter(x => x !== number)
      : [...current, number]);
  }

  async function bookSeats() {
    if (!token) { setError("Connectez-vous avant de réserver."); setScreen("account"); return; }
    if (!selectedTrip || !selectedSeats.length) return;
    await run(async () => {
      const booked = await request("/reservations", {
        method: "POST",
        body: JSON.stringify({ tripId: selectedTrip.id, seatNumbers: selectedSeats })
      });
      setReservation(booked);
      const idempotencyKey = "VYR-" + Date.now() + "-" + Math.random().toString(36).slice(2, 12);
      const payment = await request("/payments/intent", {
        method: "POST",
        body: JSON.stringify({ reservationId: booked.id, provider: "CASH_AGENCY", idempotencyKey })
      });
      setMessage(payment.message || "Réservation créée. Payez à l’agence.");
      setScreen("ticket");
    });
  }

  async function loadMyItems() {
    await run(async () => {
      const [reservations, tickets] = await Promise.all([
        request("/reservations/mine"), request("/payments/tickets/mine")
      ]);
      setMyReservations(reservations); setMyTickets(tickets); setScreen("mytrips");
    });
  }

  const money = (amount, currency = "XOF") => {
    const n = Number(amount);
    return (Number.isFinite(n) ? n.toLocaleString("fr-FR") : amount) + " " + currency;
  };
  const dateTime = value => value ? new Date(value).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" }) : "Date à confirmer";

  function Header() {
    return <View style={styles.header}>
      <View style={styles.brandRow}>
        <View style={styles.logo}><Text style={styles.logoText}>V</Text></View>
        <View><Text style={styles.brand}>VYOREA</Text><Text style={styles.tagline}>Voyagez simplement.</Text></View>
      </View>
      <TouchableOpacity style={styles.accountButton} onPress={() => setScreen(token ? "mytrips" : "account")}>
        <Text style={styles.accountText}>{token ? "Mon espace" : "Connexion"}</Text>
      </TouchableOpacity>
    </View>;
  }

  function Notice() {
    return <>
      {busy && <View style={styles.notice}><ActivityIndicator color={C.blue} /><Text style={styles.noticeText}>Traitement en cours…</Text></View>}
      {!!error && <Text style={styles.error}>{error}</Text>}
      {!!message && <Text style={styles.success}>{message}</Text>}
    </>;
  }

  function Field({ label, value, onChangeText, placeholder, secureTextEntry, keyboardType }) {
    return <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder}
        placeholderTextColor={C.muted} style={styles.input} secureTextEntry={secureTextEntry}
        keyboardType={keyboardType || "default"} autoCapitalize={keyboardType === "email-address" ? "none" : "sentences"} />
    </View>;
  }

  function Button({ title, onPress, disabled }) {
    return <TouchableOpacity style={[styles.button, disabled && styles.buttonDisabled]}
      onPress={onPress} disabled={disabled || busy}>
      <Text style={styles.buttonText}>{title}</Text>
    </TouchableOpacity>;
  }

  return <SafeAreaView style={styles.safe}>
    <StatusBar barStyle="light-content" backgroundColor={C.navy} />
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <Header />
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>LA MOBILITÉ, EN TOUTE SIMPLICITÉ</Text>
        <Text style={styles.heroTitle}>Votre prochain{"\n"}voyage commence ici.</Text>
        <Text style={styles.heroCopy}>Comparez les départs, choisissez vos places et réservez en quelques instants.</Text>
      </View>
      <View style={styles.content}>
        <View style={styles.nav}>
          <TouchableOpacity onPress={() => { setScreen("search"); setError(""); }}><Text style={[styles.navText, screen === "search" && styles.navActive]}>Voyages</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => token ? loadMyItems() : setScreen("account")}><Text style={[styles.navText, screen === "mytrips" && styles.navActive]}>Mes billets</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => setScreen("account")}><Text style={[styles.navText, screen === "account" && styles.navActive]}>{token ? "Compte" : "Connexion"}</Text></TouchableOpacity>
        </View>
        <Notice />

        {screen === "account" && <View style={styles.card}>
          <Text style={styles.cardTitle}>{registerMode ? "Créer un compte voyageur" : "Connexion voyageur"}</Text>
          {registerMode && <>
            <Field label="NOM COMPLET" value={fullName} onChangeText={setFullName} placeholder="Votre nom complet" />
            <Field label="TÉLÉPHONE (FACULTATIF)" value={phone} onChangeText={setPhone} placeholder="+229…" keyboardType="phone-pad" />
          </>}
          <Field label="ADRESSE E-MAIL" value={email} onChangeText={setEmail} placeholder="vous@exemple.com" keyboardType="email-address" />
          <Field label="MOT DE PASSE" value={password} onChangeText={setPassword} placeholder="Votre mot de passe" secureTextEntry />
          <Button title={registerMode ? "Créer mon compte" : "Se connecter"} onPress={authenticate} />
          <TouchableOpacity onPress={() => setRegisterMode(!registerMode)} style={styles.switchLink}>
            <Text style={styles.linkText}>{registerMode ? "J’ai déjà un compte" : "Créer un compte gratuitement"}</Text>
          </TouchableOpacity>
          {!!token && <Button title="Me déconnecter" onPress={() => { setToken(""); setUser(null); setMessage("Vous êtes déconnecté."); }} />}
        </View>}

        {screen === "search" && <View style={styles.card}>
          <Text style={styles.cardTitle}>Où souhaitez-vous aller ?</Text>
          <Field label="DÉPART" value={departure} onChangeText={setDeparture} placeholder="Ville de départ" />
          <Field label="DESTINATION" value={destination} onChangeText={setDestination} placeholder="Ville d’arrivée" />
          <Field label="DATE (AAAA-MM-JJ)" value={travelDate} onChangeText={setTravelDate} placeholder="2026-12-20" />
          <Button title="Rechercher les voyages  →" onPress={searchTrips} />
          <Text style={styles.helper}>Les résultats proviennent directement du serveur VYOREA.</Text>
        </View>}

        {screen === "search" && trips.map(trip => <View key={trip.id} style={styles.tripCard}>
          <Text style={styles.route}>{trip.route.originCity} → {trip.route.destinationCity}</Text>
          <Text style={styles.company}>{trip.route.company.name} · {trip.vehicle.label}</Text>
          <Text style={styles.tripDate}>{dateTime(trip.departureAt)}</Text>
          <View style={styles.tripBottom}>
            <Text style={styles.price}>{money(trip.price, trip.currency)}</Text>
            <Text style={styles.available}>{trip._count.seats} place(s) disponible(s)</Text>
          </View>
          <Button title="Choisir les places" onPress={() => openTrip(trip)} />
        </View>)}

        {screen === "seats" && selectedTrip && <View style={styles.card}>
          <Text style={styles.cardTitle}>Choisissez vos places</Text>
          <Text style={styles.company}>{selectedTrip.route.originCity} → {selectedTrip.route.destinationCity} · {money(selectedTrip.price, selectedTrip.currency)} / place</Text>
          <View style={styles.seatLegend}>
            <Text style={styles.legendItem}>● Disponible</Text><Text style={styles.legendItem}>● Sélectionnée</Text><Text style={styles.legendItem}>● Indisponible</Text>
          </View>
          <View style={styles.seatGrid}>
            {seats.map(seat => {
              const chosen = selectedSeats.includes(seat.seatNumber);
              const available = seat.status === "AVAILABLE";
              return <TouchableOpacity key={seat.seatNumber} disabled={!available}
                onPress={() => toggleSeat(seat.seatNumber)}
                style={[styles.seat, !available && styles.seatOff, chosen && styles.seatChosen]}>
                <Text style={[styles.seatText, (!available || chosen) && styles.seatTextLight]}>{seat.seatNumber}</Text>
              </TouchableOpacity>;
            })}
          </View>
          <Text style={styles.total}>Places : {selectedSeats.join(", ") || "Aucune"} </Text>
          <Text style={styles.total}>Total : {money(Number(selectedTrip.price) * selectedSeats.length, selectedTrip.currency)}</Text>
          <Button title="Réserver et obtenir mon billet" onPress={bookSeats} disabled={!selectedSeats.length} />
          <TouchableOpacity onPress={() => setScreen("search")} style={styles.switchLink}><Text style={styles.linkText}>Retour aux voyages</Text></TouchableOpacity>
        </View>}

        {screen === "ticket" && reservation && <View style={styles.card}>
          <Text style={styles.cardTitle}>Votre réservation est créée</Text>
          <Text style={styles.ticketStatus}>PAIEMENT À EFFECTUER SUR PLACE</Text>
          <Text style={styles.referenceLabel}>RÉFÉRENCE DE RÉSERVATION</Text>
          <Text selectable style={styles.reference}>{reservation.reference}</Text>
          <Text style={styles.helper}>Présentez cette référence et votre billet à l’agence ou au point d’embarquement autorisé. Réglez sur place. Le QR ne sera valable pour l’embarquement qu’après confirmation du paiement par un agent.</Text>
          {(reservation.tickets || []).map(t => <View key={t.id} style={styles.ticketBox}>
            <Text style={styles.ticketNumber}>{t.ticketNumber} · Place {t.seatNumber}</Text>
            <Text style={styles.pending}>En attente de paiement</Text>
            <View style={styles.qrWrap}><QRCode value={t.qrToken} size={150} backgroundColor="#FFFFFF" color="#0B1F3A" /></View>
            <Text selectable style={styles.qrToken}>Code de contrôle : {t.qrToken}</Text>
          </View>)}
          <Button title="Voir mes réservations" onPress={loadMyItems} />
        </View>}

        {screen === "mytrips" && <View style={styles.card}>
          <Text style={styles.cardTitle}>Mes réservations et billets</Text>
          {!token && <Text style={styles.helper}>Connectez-vous pour consulter vos billets.</Text>}
          {myReservations.map(r => <View key={r.id} style={styles.ticketBox}>
            <Text style={styles.route}>{r.trip.route.originCity} → {r.trip.route.destinationCity}</Text>
            <Text style={styles.company}>{dateTime(r.trip.departureAt)}</Text>
            <Text style={styles.reference}>Réf. {r.reference}</Text>
            <Text style={r.status === "CONFIRMED" ? styles.ticketStatus : styles.pending}>{r.status === "CONFIRMED" ? "CONFIRMÉE" : r.status}</Text>
            <Text style={styles.helper}>Places : {r.seats.map(s => s.seatInventory.seatNumber).join(", ")} · {money(r.totalAmount, r.currency)}</Text>
          </View>)}
          {myTickets.map(t => <View key={t.id} style={styles.ticketBox}>
            <Text style={styles.ticketNumber}>{t.ticketNumber} · Place {t.seatNumber}</Text>
            <Text style={t.status === "VALID" ? styles.ticketStatus : styles.pending}>{t.status}</Text>
            <View style={styles.qrWrap}><QRCode value={t.qrToken} size={150} backgroundColor="#FFFFFF" color="#0B1F3A" /></View>
            <Text selectable style={styles.qrToken}>Code de contrôle : {t.qrToken}</Text>
          </View>)}
          <Button title="Actualiser mes billets" onPress={loadMyItems} />
        </View>}

        <View style={styles.settings}>
          <Text style={styles.settingsTitle}>Connexion au serveur</Text>
          <Text style={styles.helper}>Adresse de l’API (à configurer avec l’URL du backend déployé)</Text>
          <TextInput value={apiUrl} onChangeText={setApiUrl} placeholder="https://votre-api-vyorea.com"
            placeholderTextColor={C.muted} autoCapitalize="none" keyboardType="url" style={styles.apiInput} />
        </View>
        <Text style={styles.footer}>VYOREA · Votre mobilité, notre priorité.</Text>
      </View>
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.navy },
  page: { backgroundColor: C.pale, paddingBottom: 30 },
  header: { backgroundColor: C.navy, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 18, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  logo: { width: 42, height: 42, borderRadius: 13, backgroundColor: C.blue, alignItems: "center", justifyContent: "center" },
  logoText: { color: C.white, fontSize: 25, fontWeight: "900" },
  brand: { color: C.white, fontSize: 18, fontWeight: "900", letterSpacing: 2 },
  tagline: { color: "#B8C8DF", fontSize: 11, marginTop: 2 },
  accountButton: { borderWidth: 1, borderColor: "#60748F", borderRadius: 18, paddingHorizontal: 13, paddingVertical: 8 },
  accountText: { color: C.white, fontSize: 12, fontWeight: "700" },
  hero: { backgroundColor: C.navy, paddingHorizontal: 23, paddingTop: 18, paddingBottom: 38 },
  eyebrow: { color: "#91B9F5", fontSize: 10, fontWeight: "800", letterSpacing: 1.4, marginBottom: 11 },
  heroTitle: { color: C.white, fontSize: 31, lineHeight: 37, fontWeight: "900" },
  heroCopy: { color: "#C4D1E2", fontSize: 13, lineHeight: 20, marginTop: 11 },
  content: { paddingHorizontal: 15, marginTop: -16 },
  nav: { flexDirection: "row", justifyContent: "space-around", backgroundColor: C.white, borderRadius: 13, paddingVertical: 14, marginBottom: 13, elevation: 2 },
  navText: { color: C.muted, fontSize: 12, fontWeight: "700" },
  navActive: { color: C.blue },
  card: { backgroundColor: C.white, borderRadius: 18, padding: 17, marginBottom: 13, elevation: 3 },
  cardTitle: { color: C.ink, fontSize: 17, fontWeight: "900", marginBottom: 14 },
  field: { borderWidth: 1, borderColor: C.line, borderRadius: 11, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 6, marginBottom: 10, backgroundColor: "#FCFDFF" },
  fieldLabel: { color: C.muted, fontSize: 9, fontWeight: "800", letterSpacing: 1 },
  input: { color: C.ink, fontSize: 14, paddingVertical: 7 },
  button: { backgroundColor: C.blue, borderRadius: 11, paddingVertical: 14, alignItems: "center", marginTop: 9 },
  buttonDisabled: { opacity: 0.4 },
  buttonText: { color: C.white, fontSize: 13, fontWeight: "800" },
  helper: { color: C.muted, fontSize: 10, lineHeight: 16, marginTop: 9 },
  tripCard: { backgroundColor: C.white, borderRadius: 16, padding: 16, marginBottom: 12, elevation: 2 },
  route: { color: C.ink, fontSize: 16, fontWeight: "900" },
  company: { color: C.muted, fontSize: 11, marginTop: 5 },
  tripDate: { color: C.ink, fontSize: 12, marginTop: 10, fontWeight: "700" },
  tripBottom: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 10 },
  price: { color: C.blue, fontSize: 17, fontWeight: "900" },
  available: { color: C.green, fontSize: 10, fontWeight: "700" },
  seatLegend: { flexDirection: "row", justifyContent: "space-between", marginVertical: 13 },
  legendItem: { color: C.muted, fontSize: 9 },
  seatGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 9, paddingVertical: 10 },
  seat: { width: 43, height: 43, borderRadius: 9, borderWidth: 1, borderColor: C.blue, alignItems: "center", justifyContent: "center", backgroundColor: "#EFF5FF" },
  seatOff: { backgroundColor: "#E6E9EE", borderColor: "#D2D8E0" },
  seatChosen: { backgroundColor: C.blue, borderColor: C.blue },
  seatText: { color: C.blue, fontSize: 12, fontWeight: "900" },
  seatTextLight: { color: C.white },
  total: { color: C.ink, fontSize: 12, fontWeight: "800", marginTop: 8 },
  ticketStatus: { color: C.green, fontSize: 11, fontWeight: "900", marginTop: 8 },
  pending: { color: C.amber, fontSize: 11, fontWeight: "800", marginTop: 5 },
  referenceLabel: { color: C.muted, fontSize: 9, fontWeight: "900", letterSpacing: 1, marginTop: 15 },
  reference: { color: C.navy, fontSize: 21, fontWeight: "900", marginTop: 5 },
  ticketBox: { borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, marginTop: 11 },
  ticketNumber: { color: C.ink, fontSize: 12, fontWeight: "900" },
  qrToken: { color: C.muted, fontSize: 9, lineHeight: 14, marginTop: 7 },
  qrWrap: { alignItems: "center", paddingVertical: 12 },
  switchLink: { alignItems: "center", paddingVertical: 12 },
  linkText: { color: C.blue, fontSize: 12, fontWeight: "800" },
  settings: { padding: 14, backgroundColor: C.white, borderRadius: 14, marginTop: 5 },
  settingsTitle: { color: C.ink, fontSize: 12, fontWeight: "900" },
  apiInput: { borderWidth: 1, borderColor: C.line, borderRadius: 9, color: C.ink, padding: 10, fontSize: 11, marginTop: 8 },
  notice: { flexDirection: "row", alignItems: "center", gap: 8, padding: 10, backgroundColor: "#EAF1FF", borderRadius: 9, marginBottom: 9 },
  noticeText: { color: C.blue, fontSize: 11 },
  error: { color: C.red, backgroundColor: "#FDEEEE", padding: 10, borderRadius: 9, fontSize: 11, marginBottom: 9 },
  success: { color: C.green, backgroundColor: "#EAF7EF", padding: 10, borderRadius: 9, fontSize: 11, marginBottom: 9 },
  footer: { textAlign: "center", color: C.muted, fontSize: 10, marginTop: 17, marginBottom: 10 }
});
