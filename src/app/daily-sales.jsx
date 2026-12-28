import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, StatusBar, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { CustomDatePickerModal } from '../components/CustomDatePickerModal';


import { openNewSalesDate, getDailySalesDate, getSumSales, getSumReturns } from '../database/querys';


function formatTimestamp(isoString) {
    const date = new Date(isoString);

    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();

    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');

    return `${year}/${month}/${day}  ${hours}:${minutes}:${seconds}`;
}

const formatMoney = (val = 0) =>
    Number(val || 0).toLocaleString('en-US', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    });

export default function DailyScreen() {
    const router = useRouter();
    const { theme, mode } = useTheme();
    const { user } = useAuth();
    const styles = getStyles(theme);

    const [periodDate, setPeriodDate] = useState('');
    const [endperiodDate, setEndperiodDate] = useState(null);



    const fetchDailySalesDate = async () => {
        try {
            const date = await getDailySalesDate();
            if (date) {
                setPeriodDate(date);
                setEndperiodDate(null)
            } else {
                const newDate = await openNewSalesDate();
                setPeriodDate(newDate);
            }

        } catch (error) {
            console.error('Error fetching daily sales date:', error);
        }
    };

    useEffect(() => {
        fetchDailySalesDate();
    }, []);

    const handleNewPeriod = async () => {
        const newDate = await openNewSalesDate();
        setPeriodDate(newDate);
    };

    const [totalSales, setTotalSales] = useState(0);
    const [totalReturns, setTotalReturns] = useState(0);

    const [totalSalesDiscounts, setTotalSalesDiscounts] = useState(0);
    const [totalReturnsDiscounts, setTotalReturnsDiscounts] = useState(0);

    const [totalSalesProfit, setTotalSalesProfit] = useState(0);
    const [totalReturnsProfit, setTotalReturnsProfit] = useState(0);

    useEffect(() => {
        const fetchSalesData = async () => {
            try {
                const salesData = await getSumSales(periodDate, endperiodDate);
                const returnsData = await getSumReturns(periodDate, endperiodDate);

                //sales
                setTotalSales(salesData.totalSales)
                setTotalSalesDiscounts(salesData.totalSalesDiscounts)
                setTotalSalesProfit(salesData.totalSalesProfit)

                //returns
                setTotalReturns(returnsData.totalReturns)
                setTotalReturnsDiscounts(returnsData.totalReturnsDiscounts)
                setTotalReturnsProfit(returnsData.totalReturnsProfit)

            } catch (error) {
                console.error('Error fetching sales and returns data:', error);
            }
        };

        if (periodDate) {
            fetchSalesData();
        }
    }, [periodDate, endperiodDate]);

    const [showDateModal, setShowDateModal] = useState(false);
    const [fromDateText, setFromDateText] = useState('');
    const [toDateText, setToDateText] = useState('');
    const [activePicker, setActivePicker] = useState(null);

    const handleApplyDateRange = () => {
        if (!fromDateText.trim() || !toDateText.trim()) return;

        function toIsoStringFromDate(dateStr, hours = 0, minutes = 0, seconds = 0, ms = 0) {
            const [year, month, day] = dateStr.split('-').map(Number);
            return new Date(year, month - 1, day, hours, minutes, seconds, ms).toISOString();
        }

        const startIso = toIsoStringFromDate(fromDateText);
        const endIso = toIsoStringFromDate(toDateText, 23, 59, 59, 999);


        if (toDateText.trim() < fromDateText.trim()) {
            setFromDateText('')
            return
        }

        setPeriodDate(startIso);
        setEndperiodDate(endIso);
        setShowDateModal(false);
        setActivePicker(null);
    };


    return (
        <SafeAreaView style={styles.container}>
            <StatusBar
                barStyle={mode === 'dark' ? 'light-content' : 'dark-content'}
                backgroundColor={theme.background}
            />


            <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>

                {/* الهيدر العلوي */}
                <View style={styles.headerCard}>
                    <TouchableOpacity
                        style={styles.headerIconBtn}
                        onPress={() => router.back()}
                        activeOpacity={0.7}
                    >
                        <Ionicons
                            name="arrow-back"
                            size={24}
                            color={theme.primary}
                        />
                    </TouchableOpacity>

                    <View style={styles.divider} />

                    <View style={styles.headerTitleContainer}>
                        <Text style={styles.headerText}>اليومية</Text>
                    </View>

                    <View style={styles.divider} />



                    {
                        user.role == 'admin' ? (
                            <>

                                <TouchableOpacity
                                    style={styles.headerIconBtn}
                                    onPress={() => setShowDateModal(true)}
                                    activeOpacity={0.7}
                                >

                                    <Ionicons name="calendar-outline" size={20} color={theme.primary} />
                                </TouchableOpacity>

                            </>
                        ) :
                            (
                                <>
                                    <View style={{ width: 40, }}>
                                    </View>
                                </>
                            )
                    }


                </View>

                {/* بطاقة تاريخ الفترة */}
                <View style={styles.periodDateCard}>
                    <View style={styles.periodDateHeader}>
                        <Ionicons name="calendar-outline" size={16} color={theme.primary} />
                        <Text style={styles.periodDateLabel}>
                            {endperiodDate != null ? 'خلال الفترة' : 'تاريخ بداية الفترة'}
                        </Text>
                    </View>
                    <View style={styles.horLine} />
                    <Text style={styles.periodDateValue}>
                        {endperiodDate != null
                            ? `من  :  ${fromDateText}   |   إلي  :  ${toDateText}`
                            : formatTimestamp(periodDate)}
                    </Text>

                    {endperiodDate && (
                        <>
                            <View style={styles.horLine} />

                            <TouchableOpacity
                                style={styles.resetRangeBtn}
                                onPress={fetchDailySalesDate}
                                activeOpacity={0.7}
                            >
                                <Ionicons name="time-outline" size={14} color={theme.primary} />
                                <Text style={styles.resetRangeText}>العودة للفترة الحالية</Text>
                            </TouchableOpacity>

                        </>
                    )}
                </View>

                {/* الحاوية الرئيسية للتقارير المالية */}
                <View style={styles.mainCardContainer}>

                    {/* إجمالي المبيعات */}
                    <View style={styles.rowItemBox}>
                        <Text style={styles.rowValueText}>{formatMoney(totalSales)}</Text>
                        <View style={styles.verticalDivider} />
                        <View style={styles.labelWithIcon}>
                            <Ionicons name="trending-up" size={16} color={theme.primary} />
                            <Text style={[styles.rowLabelText, { color: theme.primary }]}>إجمالي المبيعات</Text>
                        </View>
                    </View>

                    {/* إجمالي المرتجعات */}
                    <View style={[styles.rowItemBox]}>
                        <Text style={[styles.rowValueText, styles.dangerText]}>{totalReturns || 0}</Text>
                        <View style={[styles.verticalDivider]} />
                        <View style={styles.labelWithIcon}>
                            <Ionicons name="return-down-back" size={16} color={theme.primary} />
                            <Text style={[styles.rowLabelText]}>إجمالي المرتجعات</Text>
                        </View>
                    </View>

                    {/* إجمالي الخصومات */}
                    <View style={[styles.rowItemBox]}>
                        <Text style={[styles.rowValueText, styles.dangerText]}>{formatMoney(+totalSalesDiscounts - +totalReturnsDiscounts)}</Text>
                        <View style={[styles.verticalDivider]} />
                        <View style={styles.labelWithIcon}>
                            <Ionicons name="pricetag-outline" size={16} color={theme.primary} />
                            <Text style={[styles.rowLabelText]}>إجمالي الخصومات</Text>
                        </View>
                    </View>

                    {
                        user.role == 'admin' && (
                            <>
                                {/* إجمالي الارباح */}
                                <View style={[styles.rowItemBox]}>
                                    <Text style={[styles.rowValueText]}>{formatMoney(+totalSalesProfit - +totalReturnsProfit)}</Text>
                                    <View style={[styles.verticalDivider]} />
                                    <View style={styles.labelWithIcon}>
                                        <MaterialIcons name="attach-money" size={20} color={theme.primary} />
                                        <Text style={[styles.rowLabelText]}>إجمالي الارباح</Text>
                                    </View>
                                </View>
                            </>
                        )
                    }

                    <View style={styles.innerHorizontalLine} />

                    {/* الصافي */}
                    <View style={[styles.rowItemBox, styles.netRowBox]}>
                        <Text style={[styles.rowValueText, { color: theme.primary, fontSize: 18 }]}>{formatMoney(totalSales - totalReturns)}</Text>
                        <View style={[styles.verticalDivider, { height: 30 }]} />
                        <View style={styles.labelWithIcon}>
                            <Ionicons name="wallet-outline" size={18} color={theme.primary} />
                            <Text style={[styles.rowLabelText]}>الصافي النهائي</Text>
                        </View>
                    </View>

                </View>
                {
                    user.role == 'admin' && endperiodDate == null && (
                        <>

                            {/* زر بداية فترة جديدة */}
                            <TouchableOpacity
                                style={styles.newPeriodBtn}
                                onLongPress={handleNewPeriod}
                                activeOpacity={0.8}
                            >
                                <Ionicons name="refresh-circle-outline" size={20} color="#FFFFFF" />
                                <Text style={styles.newPeriodBtnText}>بداية فترة جديدة</Text>
                            </TouchableOpacity>

                        </>
                    )
                }

            </ScrollView>

            <Modal
                visible={showDateModal}
                transparent
                animationType="slide"
                onRequestClose={() => {
                    setActivePicker(null);
                    setShowDateModal(false);
                }}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <View style={styles.modalTitleContainer}>
                                <Ionicons name="calendar-outline" size={20} color={theme.primary} />
                                <Text style={styles.modalTitle}>تحديد فترة</Text>
                            </View>
                            <TouchableOpacity
                                onPress={() => {
                                    setActivePicker(null);
                                    setShowDateModal(false);
                                }}
                            >
                                <Ionicons name="close" size={20} color={theme.text} />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.editContainer}>
                            {/* حقل عرض تاريخ البداية */}
                            <Text style={styles.inputLabel}>من تاريخ</Text>
                            <TouchableOpacity
                                style={styles.dateDisplayBox}
                                onPress={() => setActivePicker('from')}
                                activeOpacity={0.75}
                            >
                                <Text style={styles.dateDisplayText}>
                                    {fromDateText || 'YYYY-MM-DD'}
                                </Text>
                            </TouchableOpacity>

                            {/* حقل عرض تاريخ النهاية */}
                            <Text style={styles.inputLabel}>إلى تاريخ</Text>
                            <TouchableOpacity
                                style={styles.dateDisplayBox}
                                onPress={() => setActivePicker('to')}
                                activeOpacity={0.75}
                            >
                                <Text style={styles.dateDisplayText}>
                                    {toDateText || 'YYYY-MM-DD'}
                                </Text>
                            </TouchableOpacity>

                            <CustomDatePickerModal
                                visible={Boolean(activePicker)}
                                initialDateStr={activePicker === 'from' ? fromDateText : toDateText}
                                theme={theme}
                                onConfirm={(selectedDateStr) => {
                                    if (activePicker === 'from') {
                                        setFromDateText(selectedDateStr);
                                    } else if (activePicker === 'to') {
                                        setToDateText(selectedDateStr);
                                    }
                                    setActivePicker(null);
                                }}
                                onClose={() => setActivePicker(null)}
                            />
                            {
                                fromDateText && toDateText && (
                                    <View style={styles.editActions}>
                                        <TouchableOpacity
                                            style={[styles.actionBtn, styles.saveBtn]}
                                            onPress={handleApplyDateRange}
                                            activeOpacity={0.8}
                                        >
                                            <Text style={styles.actionBtnText}>عرض</Text>
                                        </TouchableOpacity>
                                    </View>
                                )
                            }
                        </View>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

// 🎨 الستايلات المحدثة
const getStyles = (theme) =>
    StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: theme.background,
        },
        scrollContainer: {
            paddingHorizontal: 16,
            paddingVertical: 12,
            paddingBottom: 40,
            alignItems: 'center',
        },
        headerCard: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: theme.surface,
            borderRadius: 16,
            paddingHorizontal: 16,
            paddingVertical: 10,
            borderWidth: 1,
            borderColor: theme.border,
            marginBottom: 20,
            width: '100%',
            maxWidth: 420,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.04,
            shadowRadius: 4,
            elevation: 2,
        },
        headerIconBtn: {
            padding: 4,
        },
        headerTitleContainer: {
            alignItems: 'center',
        },
        headerText: {
            fontSize: 15,
            color: theme.text,
            fontFamily: 'CairoBold',
        },
        divider: {
            width: 1,
            height: '70%',
            backgroundColor: theme.border,
        },
        periodDateCard: {
            width: '100%',
            maxWidth: 420,
            borderWidth: 1,
            borderColor: theme.primary + '40',
            borderRadius: 16,
            paddingVertical: 12,
            paddingHorizontal: 16,
            alignItems: 'center',
            backgroundColor: theme.surface,
            marginBottom: 20,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.02,
            shadowRadius: 2,
            elevation: 1,
        },
        periodDateHeader: {
            flexDirection: 'row-reverse',
            alignItems: 'center',
            gap: 6,
            marginBottom: 4,
        },
        periodDateLabel: {
            fontSize: 13,
            color: theme.primary,
            fontFamily: 'CairoBold',
        },
        periodDateValue: {
            fontSize: 14,
            color: theme.text,
            fontFamily: 'CairoMedium',
            marginTop: 4,
        },
        resetRangeBtn: {
            marginTop: 10,
            flexDirection: 'row-reverse',
            alignItems: 'center',
            gap: 4,
            paddingVertical: 4,
            paddingHorizontal: 10,
            borderRadius: 10,
            backgroundColor: theme.primary + '12',
        },
        resetRangeText: {
            fontSize: 12,
            color: theme.primary,
            fontFamily: 'CairoBold',
        },
        horLine: {
            backgroundColor: theme.border,
            height: 1,
            width: '100%',
            marginVertical: 8,
        },
        mainCardContainer: {
            width: '100%',
            maxWidth: 420,
            borderWidth: 1,
            borderColor: theme.border,
            borderRadius: 20,
            backgroundColor: theme.surface,
            padding: 16,
            marginBottom: 24,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.04,
            shadowRadius: 4,
            elevation: 2,
        },
        rowItemBox: {
            flexDirection: 'row',
            alignItems: 'center',
            borderWidth: 1,
            borderColor: theme.border,
            borderRadius: 14,
            paddingVertical: 12,
            paddingHorizontal: 14,
            marginBottom: 12,
            backgroundColor: theme.background,
        },
        netRowBox: {
            borderColor: theme.primary + '50',
            backgroundColor: theme.primary + '08',
        },
        rowValueText: {
            flex: 1,
            textAlign: 'center',
            fontSize: 16,
            color: theme.text,
            fontFamily: 'CairoBold',
        },
        labelWithIcon: {
            flexDirection: 'row-reverse',
            alignItems: 'center',
            justifyContent: 'center',
            width: 140,
            gap: 8,
            marginHorizontal: 6,
        },
        rowLabelText: {
            textAlign: 'center',
            fontSize: 13,
            fontFamily: 'CairoBold',
            color: theme.primary,
        },
        verticalDivider: {
            width: 1,
            height: 25,
            backgroundColor: theme.border,
            marginHorizontal: 8,
        },

        dangerText: {
            color: theme.danger,
        },

        innerHorizontalLine: {
            height: 1,
            backgroundColor: theme.border,
            width: '100%',
            alignSelf: 'center',
            marginVertical: 12,
        },
        newPeriodBtn: {
            width: '100%',
            maxWidth: 420,
            backgroundColor: theme.primary,
            borderRadius: 16,
            paddingVertical: 14,
            flexDirection: 'row-reverse',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 4,
            elevation: 3,
        },
        newPeriodBtnText: {
            color: '#FFFFFF',
            fontSize: 15,
            fontFamily: 'CairoBold',
        },
        modalOverlay: {
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.6)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 20
        },
        modalContent: {
            backgroundColor: theme.surface,
            borderRadius: 20,
            padding: 22,
            width: '100%',
            maxWidth: 480,
            borderWidth: 1,
            borderColor: theme.border,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.2,
            shadowRadius: 8,
            elevation: 5,
        },
        modalHeader: {
            flexDirection: 'row-reverse',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 16,
            borderBottomWidth: 1,
            borderBottomColor: theme.border,
            paddingBottom: 12,
        },
        modalTitleContainer: {
            flexDirection: 'row-reverse',
            alignItems: 'center',
        },
        modalTitle: {
            fontSize: 15,
            fontFamily: 'CairoBold',
            color: theme.text,
            marginRight: 8,
        },
        editContainer: {
            gap: 8,
        },
        inputLabel: {
            fontSize: 13,
            fontFamily: 'CairoBold',
            color: theme.text,
            textAlign: 'right',
            marginTop: 4,
        },
        dateDisplayBox: {
            flexDirection: 'row-reverse',
            alignItems: 'center',
            gap: 10,
            borderWidth: 1,
            borderColor: theme.border,
            borderRadius: 12,
            backgroundColor: theme.background,
            paddingVertical: 11,
            paddingHorizontal: 14,
            marginBottom: 6,
        },
        dateDisplayText: {
            flex: 1,
            fontSize: 14,
            fontFamily: 'CairoMedium',
            color: theme.text,
            textAlign: 'center',
        },
        editActions: {
            width: '100%',
            marginTop: 10,
        },
        actionBtn: {
            width: '100%',
            paddingVertical: 8,
            borderRadius: 12,
            alignItems: 'center',
            justifyContent: 'center',
        },
        saveBtn: {
            backgroundColor: theme.primary,
        },
        actionBtnText: {
            color: '#FFFFFF',
            fontSize: 14,
            fontFamily: 'CairoBold',
        },
    });