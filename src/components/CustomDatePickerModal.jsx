import React, { useState, useEffect, useMemo } from 'react';
import {
    Modal,
    View,
    Text,
    TouchableOpacity,
    FlatList,
    StyleSheet,
} from 'react-native';

function getDaysInMonth(year, month) {
    return new Date(year, month, 0).getDate();
}

export function CustomDatePickerModal({
    visible,
    initialDateStr, // صيغة 'YYYY-MM-DD'
    theme,
    onConfirm,
    onClose,
    minYear = 2026,
    maxYear = new Date().getFullYear() + 1,
}) {
    const now = new Date();

    const parsed = useMemo(() => {
        if (initialDateStr) {
            const parts = initialDateStr.split('-').map(Number);
            if (parts.length === 3 && !parts.some(isNaN)) {
                return { year: parts[0], month: parts[1], day: parts[2] };
            }
        }
        return {
            year: now.getFullYear(),
            month: now.getMonth() + 1,
            day: now.getDate(),
        };
    }, [initialDateStr]);

    const [selectedYear, setSelectedYear] = useState(parsed.year);
    const [selectedMonth, setSelectedMonth] = useState(parsed.month);
    const [selectedDay, setSelectedDay] = useState(parsed.day);

    useEffect(() => {
        if (visible) {
            const clampedYear = Math.min(Math.max(parsed.year, minYear), maxYear);
            const clampedMonth = Math.min(Math.max(parsed.month, 1), 12);
            const maxDay = getDaysInMonth(clampedYear, clampedMonth);
            const clampedDay = Math.min(Math.max(parsed.day, 1), maxDay);

            setSelectedYear(clampedYear);
            setSelectedMonth(clampedMonth);
            setSelectedDay(clampedDay);
        }
    }, [visible, parsed, minYear, maxYear]);

    const years = useMemo(() => {
        const list = [];
        for (let y = maxYear; y >= minYear; y--) {
            list.push(y);
        }
        return list;
    }, [minYear, maxYear]);

    const months = useMemo(() => Array.from({ length: 12 }, (_, i) => i + 1), []);

    const days = useMemo(() => {
        const count = getDaysInMonth(selectedYear, selectedMonth);
        return Array.from({ length: count }, (_, i) => i + 1);
    }, [selectedYear, selectedMonth]);

    useEffect(() => {
        const maxDay = getDaysInMonth(selectedYear, selectedMonth);
        if (selectedDay > maxDay) {
            setSelectedDay(maxDay);
        }
    }, [selectedYear, selectedMonth, selectedDay]);

    const handleConfirm = () => {
        const mm = String(selectedMonth).padStart(2, '0');
        const dd = String(selectedDay).padStart(2, '0');
        onConfirm(`${selectedYear}-${mm}-${dd}`);
    };

    const renderColumn = (data, selectedValue, onSelect, padTwo = false) => (
        <FlatList
            data={data}
            keyExtractor={(item) => String(item)}
            showsVerticalScrollIndicator={false}
            style={styles(theme).column}
            contentContainerStyle={styles(theme).columnContent}
            renderItem={({ item }) => {
                const active = item === selectedValue;
                const label = padTwo ? String(item).padStart(2, '0') : String(item);
                return (
                    <TouchableOpacity
                        style={[
                            styles(theme).optionItem,
                            active && { backgroundColor: theme.primary + '90' },
                        ]}
                        onPress={() => onSelect(item)}
                        activeOpacity={0.75}
                    >
                        <Text
                            style={[
                                styles(theme).optionText,
                                { color: active ? '#FFFFFF' : theme.text },
                            ]}
                        >
                            {label}
                        </Text>
                    </TouchableOpacity>
                );
            }}
        />
    );

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <View style={styles(theme).overlay}>
                <View style={styles(theme).card}>
                    <Text style={styles(theme).title}>اختر التاريخ</Text>

                    <View style={styles(theme).headersRow}>
                        <Text style={styles(theme).colHeader}>السنة</Text>
                        <Text style={styles(theme).colHeader}>الشهر</Text>
                        <Text style={styles(theme).colHeader}>اليوم</Text>
                    </View>

                    <View style={styles(theme).columnsContainer}>
                        {renderColumn(years, selectedYear, setSelectedYear, false)}
                        {renderColumn(months, selectedMonth, setSelectedMonth, true)}
                        {renderColumn(days, selectedDay, setSelectedDay, true)}
                    </View>

                    <View style={styles(theme).actions}>
                        <TouchableOpacity
                            style={[styles(theme).btn, { backgroundColor: theme.primary }]}
                            onPress={handleConfirm}
                            activeOpacity={0.8}
                        >
                            <Text style={styles(theme).confirmText}>تأكيد</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles(theme).btn, styles(theme).cancelBtn]}
                            onPress={onClose}
                            activeOpacity={0.8}
                        >
                            <Text style={[styles(theme).cancelText, { color: theme.text }]}>
                                إلغاء
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = (theme) =>
    StyleSheet.create({
        overlay: {
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.65)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 20,
        },
        card: {
            width: '100%',
            maxWidth: 380,
            backgroundColor: theme.surface,
            borderRadius: 20,
            padding: 18,
            borderWidth: 1,
            borderColor: theme.border,
        },
        title: {
            fontSize: 15,
            fontFamily: 'CairoBold',
            color: theme.primary,
            textAlign: 'center',
            marginBottom: 12,
        },
        headersRow: {
            flexDirection: 'row',
            justifyContent: 'space-around',
            marginBottom: 6,
        },
        colHeader: {
            flex: 1,
            textAlign: 'center',
            fontSize: 12,
            fontFamily: 'CairoBold',
            color: theme.text,
        },
        columnsContainer: {
            flexDirection: 'row',
            height: 190,
            gap: 8,
            backgroundColor: theme.background,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: theme.border,
            padding: 6,
        },
        column: {
            flex: 1,
        },
        columnContent: {
            paddingVertical: 4,
            gap: 4,
        },
        optionItem: {
            paddingVertical: 7,
            borderRadius: 10,
            alignItems: 'center',
            justifyContent: 'center',
        },
        optionText: {
            fontSize: 14,
            fontFamily: 'CairoMedium',
        },
        actions: {
            flexDirection: 'row-reverse',
            gap: 10,
            marginTop: 16,
        },
        btn: {
            flex: 1,
            paddingVertical: 10,
            borderRadius: 12,
            alignItems: 'center',
            justifyContent: 'center',
        },
        cancelBtn: {
            backgroundColor: theme.background,
            borderWidth: 1,
            borderColor: theme.border,
        },
        confirmText: {
            color: '#FFFFFF',
            fontSize: 14,
            fontFamily: 'CairoBold',
        },
        cancelText: {
            fontSize: 14,
            fontFamily: 'CairoBold',
        },
    });