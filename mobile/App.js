import React, { useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";

const COLORS = {
  navy: "#0B1F3A",
  blue: "#1769E0",
  pale: "#F3F6FB",
  ink: "#17243A",
  muted: "#718096",
  white: "#FFFFFF",
  line: "#E3EAF3"
};

export default function App() {
  const [departure, setDeparture] = useState("Cotonou");
  const [destination, setDestination] = useState("Parakou");
  const [travelDate, setTravelDate] = useState("");

  const swapCities = () => {
    setDeparture(destination);
    setDestination(departure);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.navy} />
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <View style={styles.logo}><Text style={styles.logoText}>V</Text></View>
            <View>
              <Text style={styles.brand}>VYOREA</Text>
              <Text style={styles.tagline}>Voyagez simplement.</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.accountButton} accessibilityRole="button">
            <Text style={styles.accountText}>Connexion</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.hero}>
          <Text style={styles.eyebrow}>LE VOYAGE, EN TOUTE SIMPLICITÉ</Text>
          <Text style={styles.heroTitle}>Votre prochain{ "\n" }voyage commence ici.</Text>
          <Text style={styles.heroCopy}>Comparez les départs et préparez votre trajet en quelques instants.</Text>
        </View>

        <View style={styles.searchCard}>
          <Text style={styles.cardTitle}>Où souhaitez-vous aller ?</Text>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>DÉPART</Text>
            <TextInput
              value={departure}
              onChangeText={setDeparture}
              placeholder="Ville de départ"
              placeholderTextColor={COLORS.muted}
              style={styles.input}
              accessibilityLabel="Ville de départ"
            />
          </View>
          <View style={styles.swapWrap}>
            <View style={styles.swapLine} />
            <TouchableOpacity onPress={swapCities} style={styles.swapButton} accessibilityLabel="Inverser les villes">
              <Text style={styles.swapText}>↕</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>DESTINATION</Text>
            <TextInput
              value={destination}
              onChangeText={setDestination}
              placeholder="Ville d'arrivée"
              placeholderTextColor={COLORS.muted}
              style={styles.input}
              accessibilityLabel="Ville d'arrivée"
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>DATE DU VOYAGE</Text>
            <TextInput
              value={travelDate}
              onChangeText={setTravelDate}
              placeholder="AAAA-MM-JJ"
              placeholderTextColor={COLORS.muted}
              style={styles.input}
              accessibilityLabel="Date du voyage"
            />
          </View>
          <TouchableOpacity
            style={styles.searchButton}
            onPress={() => {}}
            accessibilityRole="button"
            accessibilityLabel="Rechercher un voyage"
          >
            <Text style={styles.searchButtonText}>Rechercher un voyage  →</Text>
          </TouchableOpacity>
          <Text style={styles.helper}>La recherche de trajets sera connectée au backend VYOREA.</Text>
        </View>

        <View style={styles.features}>
          <Text style={styles.sectionTitle}>Voyagez en confiance</Text>
          <View style={styles.featureRow}>
            <View style={styles.featureIcon}><Text>⌕</Text></View>
            <View style={styles.featureText}>
              <Text style={styles.featureTitle}>Comparez les départs</Text>
              <Text style={styles.featureCopy}>Consultez les horaires et les compagnies disponibles.</Text>
            </View>
          </View>
          <View style={styles.featureRow}>
            <View style={styles.featureIcon}><Text>✓</Text></View>
            <View style={styles.featureText}>
              <Text style={styles.featureTitle}>Réservez sereinement</Text>
              <Text style={styles.featureCopy}>Retrouvez vos réservations et vos billets au même endroit.</Text>
            </View>
          </View>
        </View>
        <Text style={styles.footer}>VYOREA · Votre mobilité, notre priorité.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.navy },
  page: { backgroundColor: COLORS.pale, paddingBottom: 28 },
  header: {
    backgroundColor: COLORS.navy, paddingHorizontal: 22, paddingTop: 16, paddingBottom: 20,
    flexDirection: "row", alignItems: "center", justifyContent: "space-between"
  },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  logo: { width: 42, height: 42, borderRadius: 13, backgroundColor: COLORS.blue, alignItems: "center", justifyContent: "center" },
  logoText: { color: COLORS.white, fontSize: 25, fontWeight: "900" },
  brand: { color: COLORS.white, fontSize: 18, fontWeight: "900", letterSpacing: 2 },
  tagline: { color: "#B8C8DF", fontSize: 11, marginTop: 2 },
  accountButton: { borderWidth: 1, borderColor: "#60748F", borderRadius: 18, paddingHorizontal: 13, paddingVertical: 8 },
  accountText: { color: COLORS.white, fontSize: 12, fontWeight: "700" },
  hero: { backgroundColor: COLORS.navy, paddingHorizontal: 24, paddingTop: 20, paddingBottom: 42 },
  eyebrow: { color: "#91B9F5", fontSize: 10, fontWeight: "800", letterSpacing: 1.5, marginBottom: 12 },
  heroTitle: { color: COLORS.white, fontSize: 32, lineHeight: 38, fontWeight: "900" },
  heroCopy: { color: "#C4D1E2", fontSize: 14, lineHeight: 21, marginTop: 12, maxWidth: 310 },
  searchCard: {
    backgroundColor: COLORS.white, marginHorizontal: 16, marginTop: -20, borderRadius: 20,
    padding: 18, shadowColor: "#10284A", shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 7 }, elevation: 5
  },
  cardTitle: { color: COLORS.ink, fontSize: 17, fontWeight: "800", marginBottom: 16 },
  field: { borderWidth: 1, borderColor: COLORS.line, borderRadius: 12, paddingHorizontal: 13, paddingTop: 9, paddingBottom: 7, backgroundColor: "#FCFDFF" },
  fieldLabel: { color: COLORS.muted, fontSize: 9, fontWeight: "800", letterSpacing: 1.1 },
  input: { color: COLORS.ink, fontSize: 15, paddingVertical: 7 },
  swapWrap: { height: 24, justifyContent: "center", alignItems: "flex-end", paddingRight: 18 },
  swapLine: { position: "absolute", left: 18, right: 18, height: 1, backgroundColor: COLORS.line },
  swapButton: { width: 30, height: 30, borderRadius: 15, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.line, alignItems: "center", justifyContent: "center" },
  swapText: { color: COLORS.blue, fontSize: 19, fontWeight: "800" },
  searchButton: { backgroundColor: COLORS.blue, borderRadius: 12, paddingVertical: 15, alignItems: "center", marginTop: 16 },
  searchButtonText: { color: COLORS.white, fontSize: 14, fontWeight: "800" },
  helper: { color: COLORS.muted, fontSize: 10, lineHeight: 15, textAlign: "center", marginTop: 10 },
  features: { paddingHorizontal: 22, paddingTop: 28 },
  sectionTitle: { color: COLORS.ink, fontSize: 18, fontWeight: "900", marginBottom: 14 },
  featureRow: { flexDirection: "row", alignItems: "center", backgroundColor: COLORS.white, borderRadius: 14, padding: 14, marginBottom: 10 },
  featureIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#EAF1FF", alignItems: "center", justifyContent: "center" },
  featureText: { flex: 1, marginLeft: 12 },
  featureTitle: { color: COLORS.ink, fontSize: 13, fontWeight: "800" },
  featureCopy: { color: COLORS.muted, fontSize: 11, lineHeight: 16, marginTop: 3 },
  footer: { textAlign: "center", color: COLORS.muted, fontSize: 10, marginTop: 16 }
});
