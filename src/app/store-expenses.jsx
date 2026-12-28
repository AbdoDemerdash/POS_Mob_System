import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View, ScrollView } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';


export default function ExpensesScreen({ navigation }) {
    const router = useRouter();

    const { theme } = useTheme();
    const styles = getStyles(theme);

    const [expenses, setExpenses] = useState([]);
    const [expenseName, setExpenseName] = useState('');
    const [amount, setAmount] = useState('');

    // مفتاح التخزين في الـ Local Storage (AsyncStorage)
    const STORAGE_KEY = '@mahsooba_daily_expenses';

    // تحميل المصروفات عند فتح الصفحة
    useEffect(() => {
        loadExpenses();
    }, []);

    const loadExpenses = async () => {
        try {
            const storedData = await AsyncStorage.getItem(STORAGE_KEY);
            if (storedData) {
                setExpenses(JSON.parse(storedData));
            }
        } catch (error) {
            console.log('Error loading expenses:', error);
        }
    };

    // حفظ المصروفات في التخزين المحلي
    const saveExpenses = async (newExpenses) => {
        try {
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newExpenses));
        } catch (error) {
            console.log('Error saving expenses:', error);
        }
    };

    // حفظ المصروفات في التخزين المحلي
    const deleteExpenses = async (newExpenses) => {
        try {
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([]));
            setExpenses([]);

        } catch (error) {
            console.log('Error deleting expenses:', error);
        }
    };

    // إضافة مصروف جديد
    const handleAddExpense = () => {
        if (!expenseName.trim() || !amount.trim()) return;

        const now = new Date();
        const hours = String(now.getHours() % 12 || 12).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const formattedTime = `${hours}:${minutes}`;
        const formattedDate = `${String(now.getDate()).padStart(2, '0')}-${String(now.getMonth() + 1).padStart(2, '0')}`;

        const newExpense = {
            id: Date.now().toString(),
            name: expenseName.trim(),
            amount: parseFloat(amount) || 0,
            time: formattedTime,
            date: formattedDate,
        };

        const updatedExpenses = [newExpense, ...expenses];
        setExpenses(updatedExpenses);
        saveExpenses(updatedExpenses);

        // تفريغ الحقول
        setExpenseName('');
        setAmount('');
    };

    // حذف مصروف
    const handleDeleteExpense = (id) => {
        const updatedExpenses = expenses.filter((item) => item.id !== id);
        setExpenses(updatedExpenses);
        saveExpenses(updatedExpenses);
    };

    // حساب إجمالي المصروفات
    const totalExpenses = expenses.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

    return (
        <SafeAreaView style={styles.safeArea}>

            {/* Header */}
            <View style={styles.headerCard}>
                <View style={styles.headerSection}>
                    <TouchableOpacity onPress={() => router.back()}>
                        <Ionicons
                            name="arrow-back"
                            size={26}
                            color={theme.primary}
                        />
                    </TouchableOpacity>
                </View>

                <View style={styles.divider} />

                <View style={styles.headerSection}>
                    <Text style={styles.headerText}>
                        المصروفات
                    </Text>
                </View>

                <View style={styles.divider} />

                <TouchableOpacity
                    style={styles.headerSection}
                    onPress={() => { }}
                    onLongPress={async () => {
                        await deleteExpenses();
                    }}
                >
                    <MaterialIcons
                        name="delete-outline"
                        size={26}
                        color={theme.danger}
                    />
                </TouchableOpacity>
            </View>

            <ScrollView
                contentContainerStyle={styles.scrollContainer}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                {/* مدخلات الإضافة (اسم المصروف والمبلغ) */}
                <View style={styles.inputsRow}>
                    <View style={[styles.subInputContainer, { flex: 1.5 }]}>
                        <Text style={styles.subFieldLabel}>اسم المصروف</Text>
                        <TextInput
                            style={styles.subTextInput}
                            value={expenseName}
                            onChangeText={setExpenseName}
                            placeholder="فودافون كاش"
                            placeholderTextColor={theme.textMuted}
                            textAlign="center"
                            cursorColor={theme.primary}
                        />
                    </View>

                    <View style={styles.subInputContainer}>
                        <Text style={styles.subFieldLabel}>المبلغ</Text>
                        <TextInput
                            style={styles.subTextInput}
                            value={amount}
                            onChangeText={setAmount}
                            placeholder="00.00"
                            placeholderTextColor={theme.textMuted}
                            keyboardType="numeric"
                            textAlign="center"
                            cursorColor={theme.primary}
                        />
                    </View>
                </View>

                {/* زر إضافة */}
                <TouchableOpacity
                    style={styles.addButtonPrimary}
                    onPress={handleAddExpense}
                    activeOpacity={0.8}
                >
                    <Text style={styles.addButtonText}>إضافة</Text>
                </TouchableOpacity>

                {/* جدول وعرض المصروفات */}
                <View style={styles.tableMainCard}>
                    <View style={styles.tableContent}>
                        {/* هيدر الجدول */}
                        <View style={styles.tableHeaderRow}>
                            <Text style={[styles.tableHeaderCell, { flex: 0.8, marginLeft: 15 }]}>الوقت</Text>
                            <Text style={[styles.tableHeaderCell, { flex: 1.9 }]}>اسم المصروف</Text>
                            <Text style={[styles.tableHeaderCell, { flex: 1 }]}>المبلغ</Text>
                        </View>

                        {/* صفوف البيانات */}
                        {expenses.map((item) => (
                            <View key={item.id} style={styles.tableBodyRow}>
                                <View style={[styles.tableBodyCell, { flex: 0.7, flexDirection: 'row', gap: 7, justifyContent: 'center' }]}>
                                    <TouchableOpacity onLongPress={() => handleDeleteExpense(item.id)}>
                                        <MaterialIcons name="delete-outline" size={20} color={theme.danger || '#D32F2F'} />
                                    </TouchableOpacity>
                                    <Text style={styles.cellText} numberOfLines={1}>{item.time}</Text>
                                </View>
                                <Text style={[styles.tableBodyCell, { flex: 1.9, fontSize: 11, }]} numberOfLines={1}>{item.name} {item.date}</Text>
                                <Text style={[styles.tableBodyCell, { flex: 1 }]} numberOfLines={1}>{item.amount}</Text>
                            </View>
                        ))}

                        {expenses.length === 0 && (
                            <View style={styles.emptyState}>
                                <Text style={styles.emptyText}>لا توجد مصروفات مسجلة</Text>
                            </View>
                        )}
                    </View>
                </View>
            </ScrollView>

            {/* شريط الإجمالي بالأسفل */}
            <View style={styles.footerTotalContainer}>
                <Text style={styles.footerTotalText}>
                    إجمالي المصروفات : {totalExpenses.toFixed(2)}
                </Text>
            </View>
        </SafeAreaView>
    );
}

const getStyles = (theme) =>
    StyleSheet.create({
        safeArea: {
            flex: 1,
            backgroundColor: theme.background,
            paddingHorizontal: 14,
            paddingTop: 10,
        },


        scrollContent: {
            paddingHorizontal: 16,
            paddingTop: 15,
            paddingBottom: 20,
            alignItems: 'center',
        },

        // Header Top Bar
        headerCard: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: theme.surface,
            borderRadius: 14,
            paddingHorizontal: 16,
            paddingVertical: 8,
            borderWidth: 1,
            borderColor: theme.border,
            marginBottom: 25,
            width: '100%',
            maxWidth: 700,
        },
        headerIconBtn: {
            padding: 4,
        },
        headerTitleContainer: {
            alignItems: 'center',
        },
        headerText: {
            fontSize: 14,
            fontWeight: '600',
            color: theme.text,
            fontFamily: 'CairoMedium',
        },
        divider: {
            width: 1,
            height: '80%',
            backgroundColor: theme.border,
        },

        inputsRow: {
            flexDirection: 'row',
            gap: 12,
            width: '100%',
            marginBottom: 15,
        },
        subInputContainer: {
            flex: 1,
            position: 'relative',
            marginTop: 6,
        },
        subFieldLabel: {
            position: 'absolute',
            top: -11,
            right: 12,
            backgroundColor: theme.background,
            fontSize: 11,
            paddingHorizontal: 4,
            fontFamily: 'CairoMedium',
            color: theme.primary,
            zIndex: 1,
        },
        subTextInput: {
            height: 57,
            borderWidth: 1,
            borderColor: theme.primary,
            borderRadius: 14,
            fontSize: 14,
            fontFamily: 'CairoMedium',
            color: theme.text,
            backgroundColor: theme.background,
            textAlign: 'center',
        },

        addButtonPrimary: {
            width: '100%',
            height: 40,
            backgroundColor: theme.primary,
            borderRadius: 14,
            justifyContent: 'center',
            alignItems: 'center',
            marginBottom: 20,
        },
        addButtonText: {
            color: '#FFFFFF',
            fontSize: 16,
            fontFamily: 'CairoBold',
        },


        tableMainCard: {
            width: '100%',
            backgroundColor: theme.surface,
            borderRadius: 16,
            padding: 10,
            borderWidth: 1,
            borderColor: theme.border,
            minHeight: 350,
        },
        tableContent: {
            gap: 6,
        },
        tableHeaderRow: {
            flexDirection: 'row',
            backgroundColor: theme.background,
            borderRadius: 8,
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingVertical: 8,
        },
        tableBodyRow: {
            flexDirection: 'row',
            backgroundColor: theme.background,
            borderRadius: 8,
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingVertical: 8,
        },
        tableHeaderCell: {
            justifyContent: 'center',
            alignItems: 'center',
            color: theme.primary,
            fontSize: 12,
            fontFamily: 'CairoBold',
            textAlign: 'center',
        },
        tableBodyCell: {
            justifyContent: 'center',
            alignItems: 'center',
            color: theme.text,
            fontSize: 12,
            fontFamily: 'CairoMedium',
            textAlign: 'center',
        },
        cellText: {
            color: theme.text,
            fontSize: 11,
            fontFamily: 'CairoMedium',
        },
        emptyState: {
            minHeight: 150,
            alignItems: 'center',
            justifyContent: 'center',
        },
        emptyText: {
            color: theme.textMuted,
            fontSize: 13,
            fontFamily: 'CairoMedium',
        },
        footerTotalContainer: {
            width: '91%',
            alignSelf: 'center',
            height: 50,
            backgroundColor: theme.surface,
            borderWidth: 1.5,
            borderColor: theme.primary,
            borderRadius: 14,
            justifyContent: 'center',
            alignItems: 'center',
            marginBottom: 20,
        },
        footerTotalText: {
            fontSize: 14,
            fontFamily: 'CairoBold',
            color: theme.primary,
        },
    });