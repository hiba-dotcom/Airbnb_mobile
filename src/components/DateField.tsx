import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { formatDate } from '@/dates';
import { colors, radius } from '@/theme';

interface DateFieldProps {
  label: string;
  value: Date;
  minimumDate: Date;
  onChange: (date: Date) => void;
}

export function DateField({ label, value, minimumDate, onChange }: DateFieldProps) {
  if (Platform.OS === 'ios') {
    // Sur iOS, le sélecteur est un composant affiché directement dans l'écran.
    return (
      <View style={[styles.row, styles.rowIos]}>
        <Text style={styles.label}>{label}</Text>
        <DateTimePicker
          value={value}
          mode="date"
          display="compact"
          minimumDate={minimumDate}
          onChange={(_event, date) => {
            if (date) onChange(date);
          }}
        />
      </View>
    );
  }

  // Sur Android, le sélecteur s'ouvre dans une fenêtre quand on appuie sur la ligne.
  return (
    <Pressable
      style={styles.row}
      onPress={() =>
        DateTimePickerAndroid.open({
          value,
          mode: 'date',
          minimumDate,
          onChange: (_event, date) => {
            if (date) onChange(date);
          },
        })
      }
    >
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{formatDate(value)}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius,
    paddingHorizontal: 14,
    paddingVertical: 14,
    backgroundColor: colors.white,
  },
  rowIos: { paddingVertical: 8 },
  label: { fontSize: 14, fontWeight: '600', color: colors.text },
  value: { fontSize: 15, color: colors.text },
});
