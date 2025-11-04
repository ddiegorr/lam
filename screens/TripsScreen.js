// screens/TripsScreen.js - CON DATE PICKER NATIVI E FORMATO gg/mm/aaaa
import React, { useState, useCallback } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, Alert, TextInput, Platform } from 'react-native';
import { Text, Portal, Modal, ActivityIndicator } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { COLORS, SPACING, BORDER_RADIUS, FONT_SIZES, FONT_WEIGHTS } from '../styles/theme';
import { commonStyles } from '../styles/commonStyles';
import DatabaseService from '../services/DatabaseService';
import LocationAutocompleteService from '../services/LocationAutocompleteService';

const TRIP_TYPES = {
  local: { label: 'Local', color: COLORS.secondary },
  day: { label: 'Day', color: COLORS.tertiary },
  'multi-day': { label: 'Multi-day', color: COLORS.primary }
};

export default function TripsScreen({ navigation }) {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [filterType, setFilterType] = useState(null);
  
  const [form, setForm] = useState({
    name: '', type: 'local', destination: '', startDate: new Date(), 
    endDate: new Date(), notes: ''
  });
  
  const [errors, setErrors] = useState({ startDate: null, endDate: null });
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);

  useFocusEffect(useCallback(() => { loadTrips(); }, [filterType]));

  const loadTrips = async () => {
    try {
      setLoading(true);
      let allTrips = await DatabaseService.getTrips();
      if (filterType) allTrips = allTrips.filter(t => t.type === filterType);
      setTrips(allTrips);
    } catch (error) {
      Alert.alert('Errore', 'Impossibile caricare i viaggi');
    } finally {
      setLoading(false);
    }
  };

  const validateDates = (startDate, endDate) => {
    const newErrors = { startDate: null, endDate: null };
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    
    if (start < today) {
      newErrors.startDate = 'La data di inizio non può essere nel passato';
    }
    
    const end = new Date(endDate);
    end.setHours(0, 0, 0, 0);
    
    if (end < start) {
      newErrors.endDate = 'La data di fine deve essere dopo la data di inizio';
    }
    
    setErrors(newErrors);
    return !newErrors.startDate && !newErrors.endDate;
  };

  const handleCreate = async () => {
    if (!form.name.trim() || !form.destination.trim()) {
      Alert.alert('Errore', 'Nome e destinazione sono obbligatori');
      return;
    }
    
    if (!validateDates(form.startDate, form.endDate)) {
      Alert.alert('Errore Date', 'Controlla le date inserite');
      return;
    }

    try {
      await DatabaseService.createTrip({
        name: form.name.trim(),
        type: form.type,
        destination: form.destination.trim(),
        startDate: form.startDate.toISOString().split('T')[0],
        endDate: form.endDate.toISOString().split('T')[0],
        notes: form.notes.trim()
      });
      
      setForm({ name: '', type: 'local', destination: '', startDate: new Date(), endDate: new Date(), notes: '' });
      setErrors({ startDate: null, endDate: null });
      setShowCreateModal(false);
      await loadTrips();
      Alert.alert('Successo', 'Viaggio creato con successo!');
    } catch (error) {
      Alert.alert('Errore', 'Impossibile creare il viaggio');
    }
  };

  const handleDelete = (id, name) => {
    Alert.alert('Elimina Viaggio', `Sicuro di eliminare "${name}"?`, [
      { text: 'No', style: 'cancel' },
      { text: 'Elimina', style: 'destructive', onPress: async () => {
        try {
          await DatabaseService.deleteTrip(id);
          await loadTrips();
          Alert.alert('Successo', 'Viaggio eliminato');
        } catch (error) {
          Alert.alert('Errore', 'Impossibile eliminare');
        }
      }}
    ]);
  };

  const searchDestination = async (text) => {
    setForm({ ...form, destination: text });
    if (text.length > 2) {
      try {
        const results = await LocationAutocompleteService.searchLocations(text);
        setSuggestions(results.slice(0, 5));
        setShowSuggestions(true);
      } catch (error) {
        console.error(error);
      }
    } else {
      setShowSuggestions(false);
    }
  };

  // Formato gg/mm/aaaa per visualizzazione liste
  const formatDateShort = (dateString) => {
    return new Date(dateString).toLocaleDateString('it-IT', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  // Formato gg/mm/aaaa per date picker
  const formatDatePicker = (date) => {
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const onStartDateChange = (event, selectedDate) => {
    if (Platform.OS === 'android') setShowStartPicker(false);
    if (event.type === 'dismissed') {
      setShowStartPicker(false);
      return;
    }
    if (selectedDate) {
      const newStartDate = new Date(selectedDate);
      newStartDate.setHours(12, 0, 0, 0);
      setForm({ 
        ...form, 
        startDate: newStartDate, 
        endDate: newStartDate > form.endDate ? newStartDate : form.endDate 
      });
      validateDates(newStartDate, newStartDate > form.endDate ? newStartDate : form.endDate);
    }
  };

  const onEndDateChange = (event, selectedDate) => {
    if (Platform.OS === 'android') setShowEndPicker(false);
    if (event.type === 'dismissed') {
      setShowEndPicker(false);
      return;
    }
    if (selectedDate) {
      const newEndDate = new Date(selectedDate);
      newEndDate.setHours(12, 0, 0, 0);
      setForm({ ...form, endDate: newEndDate });
      validateDates(form.startDate, newEndDate);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={commonStyles.safeArea}>
        <View style={commonStyles.emptyState}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={commonStyles.safeArea}>
      <View style={styles.header}>
        <Text style={commonStyles.headerTitle}>Viaggi</Text>
        <TouchableOpacity style={styles.filterBtn} onPress={() => setShowFilterModal(true)}>
          <Ionicons name="filter-outline" size={20} color={COLORS.text} />
        </TouchableOpacity>
      </View>

      {trips.length === 0 ? (
        <View style={commonStyles.emptyState}>
          <Ionicons name="map-outline" size={64} color={COLORS.textSecondary} />
          <Text style={commonStyles.emptyText}>Nessun viaggio trovato.{'\n'}Crea il tuo primo viaggio!</Text>
        </View>
      ) : (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
          {trips.map((trip) => (
            <View key={trip.id} style={commonStyles.card}>
              <View style={commonStyles.spaceBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.tripTitle}>{trip.name}</Text>
                  <Text style={commonStyles.textSecondary}>
                    {formatDateShort(trip.start_date)}{trip.end_date !== trip.start_date && ` - ${formatDateShort(trip.end_date)}`}
                  </Text>
                </View>
                <View style={[styles.badge, { backgroundColor: TRIP_TYPES[trip.type].color + '20' }]}>
                  <Text style={[styles.badgeText, { color: TRIP_TYPES[trip.type].color }]}>
                    {TRIP_TYPES[trip.type].label}
                  </Text>
                </View>
              </View>

              <View style={styles.destination}>
                <Ionicons name="location-outline" size={16} color={COLORS.textSecondary} />
                <Text style={commonStyles.textSecondary}>{trip.destination}</Text>
              </View>

              <View style={styles.actions}>
                <TouchableOpacity style={styles.actionBtn} onPress={() => navigation.navigate('TripDetails', { tripId: trip.id })}>
                  <Ionicons name="information-circle-outline" size={18} color={COLORS.primary} />
                  <Text style={[styles.actionText, { color: COLORS.primary }]}>Dettagli</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionBtn} onPress={() => handleDelete(trip.id, trip.name)}>
                  <Ionicons name="trash-outline" size={18} color={COLORS.error} />
                  <Text style={[styles.actionText, { color: COLORS.error }]}>Elimina</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </ScrollView>
      )}

      <TouchableOpacity style={commonStyles.fab} onPress={() => setShowCreateModal(true)}>
        <Ionicons name="add" size={28} color={COLORS.white} />
      </TouchableOpacity>

      {/* CREATE MODAL */}
      <Portal>
        <Modal visible={showCreateModal} onDismiss={() => { setShowCreateModal(false); setErrors({ startDate: null, endDate: null }); }} contentContainerStyle={styles.modal}>
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.modalHeader}>
              <Text style={commonStyles.modalTitle}>Crea Viaggio</Text>
              <TouchableOpacity onPress={() => { setShowCreateModal(false); setErrors({ startDate: null, endDate: null }); }}>
                <Ionicons name="close" size={20} color={COLORS.error} />
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Nome *</Text>
            <TextInput style={styles.input} value={form.name} onChangeText={(v) => setForm({ ...form, name: v })} 
              placeholder="Es. Weekend a Roma" placeholderTextColor={COLORS.textTertiary} />

            <Text style={styles.label}>Tipo *</Text>
            <View style={styles.typeSelector}>
              {Object.keys(TRIP_TYPES).map((type) => (
                <TouchableOpacity key={type} style={[styles.typeBtn, form.type === type && styles.typeBtnActive]}
                  onPress={() => setForm({ ...form, type })}>
                  <Text style={[styles.typeText, form.type === type && styles.typeTextActive]}>
                    {TRIP_TYPES[type].label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Destinazione *</Text>
            <TextInput style={styles.input} value={form.destination} onChangeText={searchDestination}
              placeholder="Cerca città..." placeholderTextColor={COLORS.textTertiary} />
            
            {showSuggestions && suggestions.length > 0 && (
              <View style={styles.suggestions}>
                {suggestions.map((s) => (
                  <TouchableOpacity key={s.id} style={styles.suggestionItem}
                    onPress={() => { setForm({ ...form, destination: s.name }); setShowSuggestions(false); }}>
                    <Ionicons name="location-outline" size={14} color={COLORS.textSecondary} />
                    <Text style={styles.suggestionText}>{s.name}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* DATA INIZIO */}
            <Text style={styles.label}>Data Inizio *</Text>
            <TouchableOpacity 
              style={[styles.dateBtn, showStartPicker && styles.dateBtnActive, errors.startDate && styles.dateBtnError]} 
              onPress={() => setShowStartPicker(true)}
            >
              <Ionicons name="calendar-outline" size={20} 
                color={errors.startDate ? COLORS.error : showStartPicker ? COLORS.primary : COLORS.text} />
              <Text style={[styles.dateText, showStartPicker && styles.dateTextActive, errors.startDate && styles.dateTextError]}>
                {formatDatePicker(form.startDate)}
              </Text>
            </TouchableOpacity>
            
            {errors.startDate && (
              <View style={styles.errorContainer}>
                <Ionicons name="alert-circle" size={14} color={COLORS.error} />
                <Text style={styles.errorText}>{errors.startDate}</Text>
              </View>
            )}
            
            {showStartPicker && (
              <View style={styles.datePickerContainer}>
                <DateTimePicker value={form.startDate} mode="date" display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={onStartDateChange} minimumDate={new Date()} locale="it-IT" />
                {Platform.OS === 'ios' && (
                  <TouchableOpacity style={styles.confirmBtn} onPress={() => { setShowStartPicker(false); validateDates(form.startDate, form.endDate); }}>
                    <Text style={styles.confirmBtnText}>Conferma Data</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

            {/* DATA FINE */}
            <Text style={styles.label}>Data Fine *</Text>
            <TouchableOpacity 
              style={[styles.dateBtn, showEndPicker && styles.dateBtnActive, errors.endDate && styles.dateBtnError]} 
              onPress={() => setShowEndPicker(true)}
            >
              <Ionicons name="calendar-outline" size={20} 
                color={errors.endDate ? COLORS.error : showEndPicker ? COLORS.primary : COLORS.text} />
              <Text style={[styles.dateText, showEndPicker && styles.dateTextActive, errors.endDate && styles.dateTextError]}>
                {formatDatePicker(form.endDate)}
              </Text>
            </TouchableOpacity>
            
            {errors.endDate && (
              <View style={styles.errorContainer}>
                <Ionicons name="alert-circle" size={14} color={COLORS.error} />
                <Text style={styles.errorText}>{errors.endDate}</Text>
              </View>
            )}
            
            {showEndPicker && (
              <View style={styles.datePickerContainer}>
                <DateTimePicker value={form.endDate} mode="date" display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={onEndDateChange} minimumDate={form.startDate} locale="it-IT" />
                {Platform.OS === 'ios' && (
                  <TouchableOpacity style={styles.confirmBtn} onPress={() => { setShowEndPicker(false); validateDates(form.startDate, form.endDate); }}>
                    <Text style={styles.confirmBtnText}>Conferma Data</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

            <TouchableOpacity style={[commonStyles.button, { marginTop: SPACING.xl }]} onPress={handleCreate}>
              <Text style={commonStyles.buttonText}>Crea Viaggio</Text>
            </TouchableOpacity>
          </ScrollView>
        </Modal>
      </Portal>

      {/* FILTER MODAL */}
      <Portal>
        <Modal visible={showFilterModal} onDismiss={() => setShowFilterModal(false)} contentContainerStyle={commonStyles.modal}>
          <View style={styles.modalHeader}>
            <Text style={commonStyles.modalTitle}>Filtra Viaggi</Text>
            <TouchableOpacity onPress={() => setShowFilterModal(false)}>
              <Ionicons name="close" size={20} color={COLORS.error} />
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={[commonStyles.modalOption, !filterType && styles.filterActive]}
            onPress={() => { setFilterType(null); setShowFilterModal(false); }}>
            <Text style={commonStyles.text}>Tutti i viaggi</Text>
          </TouchableOpacity>

          {Object.keys(TRIP_TYPES).map((type) => (
            <TouchableOpacity key={type} style={[commonStyles.modalOption, filterType === type && styles.filterActive]}
              onPress={() => { setFilterType(type); setShowFilterModal(false); }}>
              <Text style={commonStyles.text}>{TRIP_TYPES[type].label} Trip</Text>
            </TouchableOpacity>
          ))}
        </Modal>
      </Portal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: SPACING.xl, paddingVertical: SPACING.lg },
  filterBtn: { backgroundColor: COLORS.surfaceVariant, borderRadius: BORDER_RADIUS.md, padding: SPACING.md, borderWidth: 1, borderColor: COLORS.borderLight },
  content: { paddingHorizontal: SPACING.xl, paddingBottom: 100 },
  tripTitle: { fontSize: FONT_SIZES.lg, fontWeight: FONT_WEIGHTS.bold, color: COLORS.text, marginBottom: SPACING.xs },
  badge: { paddingHorizontal: SPACING.sm, paddingVertical: SPACING.xs, borderRadius: BORDER_RADIUS.md },
  badgeText: { fontSize: FONT_SIZES.xs, fontWeight: FONT_WEIGHTS.semibold, textTransform: 'uppercase' },
  destination: { flexDirection: 'row', alignItems: 'center', marginTop: SPACING.md, gap: SPACING.xs },
  actions: { flexDirection: 'row', marginTop: SPACING.lg, gap: SPACING.md },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs, paddingVertical: SPACING.sm, paddingHorizontal: SPACING.md, backgroundColor: COLORS.surfaceVariant, borderRadius: BORDER_RADIUS.sm },
  actionText: { fontSize: FONT_SIZES.sm, fontWeight: FONT_WEIGHTS.semibold },
  modal: { backgroundColor: COLORS.surface, margin: SPACING.xl, padding: SPACING.lg, borderRadius: BORDER_RADIUS.lg, maxHeight: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.md },
  label: { fontSize: FONT_SIZES.sm, fontWeight: FONT_WEIGHTS.semibold, color: COLORS.text, marginTop: SPACING.md, marginBottom: SPACING.xs },
  input: { backgroundColor: COLORS.surfaceVariant, borderRadius: BORDER_RADIUS.md, padding: SPACING.md, fontSize: FONT_SIZES.base, color: COLORS.text, borderWidth: 1, borderColor: COLORS.borderLight },
  dateBtn: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, backgroundColor: COLORS.surfaceVariant, borderRadius: BORDER_RADIUS.md, padding: SPACING.md, borderWidth: 1, borderColor: COLORS.borderLight },
  dateBtnActive: { borderColor: COLORS.primary, borderWidth: 2, backgroundColor: COLORS.primary + '10' },
  dateBtnError: { borderColor: COLORS.error, borderWidth: 2, backgroundColor: COLORS.error + '10' },
  dateText: { fontSize: FONT_SIZES.base, color: COLORS.text, flex: 1 },
  dateTextActive: { color: COLORS.primary, fontWeight: FONT_WEIGHTS.semibold },
  dateTextError: { color: COLORS.error },
  datePickerContainer: { marginTop: SPACING.sm, backgroundColor: COLORS.surfaceVariant, borderRadius: BORDER_RADIUS.md, padding: SPACING.md, borderWidth: 1, borderColor: COLORS.primary },
  confirmBtn: { backgroundColor: COLORS.primary, borderRadius: BORDER_RADIUS.md, padding: SPACING.md, marginTop: SPACING.sm, alignItems: 'center' },
  confirmBtnText: { color: COLORS.white, fontSize: FONT_SIZES.base, fontWeight: FONT_WEIGHTS.semibold },
  errorContainer: { flexDirection: 'row', alignItems: 'center', marginTop: SPACING.xs, gap: SPACING.xs },
  errorText: { fontSize: FONT_SIZES.sm, color: COLORS.error, flex: 1 },
  typeSelector: { flexDirection: 'row', gap: SPACING.xs },
  typeBtn: { flex: 1, paddingVertical: SPACING.sm, backgroundColor: COLORS.surfaceVariant, borderRadius: BORDER_RADIUS.sm, alignItems: 'center', borderWidth: 1, borderColor: COLORS.borderLight },
  typeBtnActive: { backgroundColor: COLORS.primary + '20', borderColor: COLORS.primary },
  typeText: { fontSize: FONT_SIZES.xs, color: COLORS.textSecondary, fontWeight: FONT_WEIGHTS.semibold },
  typeTextActive: { color: COLORS.primary },
  suggestions: { backgroundColor: COLORS.surfaceVariant, borderRadius: BORDER_RADIUS.md, marginTop: SPACING.xs, borderWidth: 1, borderColor: COLORS.borderLight, maxHeight: 150 },
  suggestionItem: { flexDirection: 'row', alignItems: 'center', padding: SPACING.sm, gap: SPACING.xs, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  suggestionText: { fontSize: FONT_SIZES.sm, color: COLORS.text },
  filterActive: { backgroundColor: COLORS.primary + '20', borderWidth: 1, borderColor: COLORS.primary },
});