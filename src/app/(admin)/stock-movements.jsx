import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View, } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/context/ThemeContext';

import InvoiceDetailsModal from '@/components/InvoiceDetailsModal';
import { getStockHistory } from '@/database/querys';

export default function QuantityHistoryScreen() {
    const router = useRouter();
    const { theme, mode } = useTheme();
    const styles = getStyles(theme);

    const [selectedInvoiceForModal, setSelectedInvoiceForModal] = useState([]);
    const [isDetailsModalVisible, setIsDetailsModalVisible] = useState(false);

    const [activeTab, setActiveTab] = useState('add'); // 'add' | 'reduce'
    const [loading, setLoading] = useState(false);
    const [invoicesData, setInvoicesData] = useState([]);

    const parseProductsSafely = (rawProducts) => {
        if (!rawProducts) return [];
        if (Array.isArray(rawProducts)) return rawProducts;
        try {
            const parsed = JSON.parse(rawProducts);
            return Array.isArray(parsed) ? parsed : [];
        } catch (e) {
            console.warn('Invalid products JSON:', e);
            return [];
        }
    };

    const formatDateShort = (createdAt) => {
        if (!createdAt) return '';
        const datePart = String(createdAt).split(' ')[0];
        const [year, month, day] = datePart.split('-');
        if (!year || !month || !day) return datePart;
        return `${Number(day)}/${Number(month)}/${year}`;
    };

    const mapStockHistoryToInvoices = (rows) => {
        if (!Array.isArray(rows)) return [];

        return rows.map((row) => {
            const items = parseProductsSafely(row.products);

            return {
                id: row.id,
                invoiceNumber: row.id,
                operationType: row.operation_type,
                date: formatDateShort(row.created_at),
                totalWholesalePrice: Number(row.total_wholesale) || 0,
                totalQuantity: Number(row.total_quantity) || 0,
                badgeCode: String(row.total_quantity),
                items: items.map((item, index) => ({
                    id: String(`${row.id}-${index}`),
                    code: String(item.code ?? ''),
                    name: String(item.name ?? ''),
                    qty: String(item.qty ?? ''),
                    wholesale: String(item.wholesale ?? ''),
                    selling: String(item.selling ?? ''),
                })),
            };
        });
    };

    const getStockHistoryByActiveTab = async (activeTab) => {
        setLoading(true);
        try {
            const stockHistory = await getStockHistory(activeTab);
            const formattedInvoices = mapStockHistoryToInvoices(stockHistory);
            setInvoicesData(formattedInvoices);

        } catch (error) {
            console.error('Error loading StockHistory data:', error);
            setInvoicesData([]);

        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        getStockHistoryByActiveTab(activeTab);

    }, [activeTab]);

  
    return (
        <SafeAreaView style={styles.container}>
            <StatusBar
                barStyle={mode === 'dark' ? 'light-content' : 'dark-content'}
                backgroundColor={theme.background}
            />

            <ScrollView
                contentContainerStyle={styles.scrollContainer}
                showsVerticalScrollIndicator={false}
            >
                {/* Header Top Bar */}
                <View style={styles.headerCard}>
                    <TouchableOpacity style={styles.headerIconBtn} onPress={() => router.back()} activeOpacity={0.7}>
                        <Ionicons name="arrow-back" size={26} color={theme.primary} />
                    </TouchableOpacity>

                    <View style={styles.divider} />

                    <View style={styles.headerTitleContainer}>
                        <Text style={styles.headerText}>سجل حركة الكميات</Text>
                    </View>

                    <View style={styles.divider} />

                    <View style={styles.headerIconBtn} />
                </View>

                {/* Tabs Container (فواتير تقليل / فواتير إضافة) */}
                <View style={styles.tabBarContainer}>
                    <TouchableOpacity
                        style={[
                            styles.tabButton,
                            activeTab === 'reduce' && styles.activeTabButtonReduce,
                        ]}
                        activeOpacity={0.8}
                        onPress={() => setActiveTab('reduce')}
                    >
                        <Ionicons
                            name="remove"
                            size={20}
                            color={activeTab === 'reduce' ? '#FFFFFF' : theme.textMuted}
                        />
                        <Text
                            style={[
                                styles.tabText,
                                activeTab === 'reduce' ? styles.activeTabText : { color: theme.textMuted },
                            ]}
                        >
                            فواتير تقليل
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[
                            styles.tabButton,
                            activeTab === 'add' && styles.activeTabButtonAdd,
                        ]}
                        activeOpacity={0.8}
                        onPress={() => setActiveTab('add')}
                    >
                        <Ionicons
                            name="add"
                            size={20}
                            color={activeTab === 'add' ? '#FFFFFF' : theme.textMuted}
                        />
                        <Text
                            style={[
                                styles.tabText,
                                activeTab === 'add' ? styles.activeTabText : { color: theme.textMuted },
                            ]}
                        >
                            فواتير إضافة
                        </Text>
                    </TouchableOpacity>
                </View>

                {/* عدد النتائج */}
                <View style={styles.resultsMinimalRow}>
                    <View style={styles.resultsLine} />
                    <Text style={styles.resultsMinimalText}>
                        {loading ? 'جاري التحميل...' : `عرض ${invoicesData.length} فاتورة مسجلة`}
                    </Text>
                    <View style={styles.resultsLine} />
                </View>

                {/* حالة التحميل / حالة عدم وجود فواتير / قائمة الفواتير */}
                {loading ? (
                    <View style={styles.stateBox}>
                        <ActivityIndicator size="large" color={theme.primary} />
                        <Text style={styles.stateText}>جاري تحميل الفواتير...</Text>
                    </View>
                ) : invoicesData.length === 0 ? (
                    <View style={styles.stateBox}>
                        <Ionicons name="receipt-outline" size={42} color={theme.textMuted} />
                        <Text style={styles.stateText}>لا توجد فواتير</Text>
                    </View>
                ) : (
                    invoicesData.map((invoice, index) => (
                        <View key={invoice.id} style={styles.invoiceWrapper}>
                            {/* Invoice Metadata Header */}
                            <View style={styles.invoiceMetaHeader}>
                                <View style={styles.metaRightGroup}>
                                    <Text style={styles.metaDateText}>{invoice.date}</Text>
                                    <View style={styles.invoiceBadgeNumber}>
                                        <Text style={styles.invoiceBadgeNumberText}>
                                            {index + 1}
                                        </Text>
                                    </View>
                                </View>
                            </View>

                            {/* Invoice Table Card */}
                            <View style={styles.invoiceCard}>
                                {/* Top info in Card (الكود والمجموع) */}
                                <View style={styles.cardHeaderRow}>
                                    <TouchableOpacity
                                        style={styles.badgeCodeBox}
                                        onPress={() => {
                                            setSelectedInvoiceForModal(invoice.items);
                                            setIsDetailsModalVisible(true);
                                        }}
                                    >
                                        <MaterialCommunityIcons name="barcode-scan" size={16} color="#FFFFFF" />
                                        <Text style={styles.badgeCodeText}>{invoice.badgeCode}</Text>
                                    </TouchableOpacity>

                                    <Text style={styles.totalPriceText}>
                                        إجمالي سعر الجملة : {invoice.totalWholesalePrice}
                                    </Text>
                                </View>

                                {/* Table */}
                                <View style={styles.tableContainer}>
                                    {/* Table Header */}
                                    <View style={styles.tableHeaderRow}>
                                        <Text style={[styles.tableCellHeader, { flex: 0.8 }]}>س بيع</Text>
                                        <Text style={[styles.tableCellHeader, { flex: 0.8 }]}>جملة</Text>
                                        <Text style={[styles.tableCellHeader, { flex: 0.8 }]}>كمية</Text>
                                        <Text style={[styles.tableCellHeader, { flex: 2 }]}>اسم المنتج</Text>
                                        <Text style={[styles.tableCellHeader, { flex: 0.8 }]}>الكود</Text>
                                    </View>

                                    {/* Table Body */}
                                    {invoice.items.map((item, itemIdx) => (
                                        <View key={item.id || itemIdx} style={styles.tableBodyRow}>
                                            <Text style={[styles.tableCellBody, { flex: 0.8 }]} numberOfLines={1}>
                                                {item.selling}
                                            </Text>
                                            <Text style={[styles.tableCellBody, { flex: 0.8 }]}>
                                                {item.wholesale}
                                            </Text>
                                            <Text style={[styles.tableCellBody, { flex: 0.8 }]}>
                                                {item.qty}
                                            </Text>
                                            <Text style={[styles.tableCellBody, { flex: 2 }]} numberOfLines={1}>
                                                {item.name}
                                            </Text>
                                            <Text style={[styles.tableCellBody, { flex: 0.8 }]}>
                                                {item.code}
                                            </Text>
                                        </View>
                                    ))}
                                </View>
                            </View>

                            {/* Divider Line between Invoices */}
                            {index < invoicesData.length - 1 && (
                                <View style={styles.invoiceSeparator} />
                            )}
                        </View>
                    ))
                )}
            </ScrollView>

            <InvoiceDetailsModal
                visible={isDetailsModalVisible}
                onClose={() => setIsDetailsModalVisible(false)}
                invoice={selectedInvoiceForModal}
            />
        </SafeAreaView>
    );
}
const getStyles = (theme) =>
    StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: theme.background,
        },
        scrollContainer: {
            paddingHorizontal: 16,
            paddingVertical: 12,
            paddingBottom: 30,
            alignItems: 'center',
        },

        // Top Navigation Header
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
            marginBottom: 20,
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

        // Tabs Container
        tabBarContainer: {
            flexDirection: 'row',
            backgroundColor: theme.border,
            borderRadius: 30,
            padding: 4,
            marginBottom: 16,
            gap: 6,
            width: '100%',
            maxWidth: 700,
        },
        tabButton: {
            flex: 1,
            height: 35,
            borderRadius: 30,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 5,
        },
        activeTabButtonAdd: {
            backgroundColor: theme.primary,
        },
        activeTabButtonReduce: {
            backgroundColor: theme.primary,
        },
        tabText: {
            fontSize: 13,
            fontFamily: 'CairoMedium',
        },
        activeTabText: {
            color: '#FFFFFF',
            fontFamily: 'CairoBold',
        },

        // Results Count Container

        resultsMinimalRow: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 16,
            width: '100%',
            maxWidth: 700,
            gap: 12,
            paddingHorizontal: 10,
        },
        resultsLine: {
            flex: 1,
            height: 1,
            backgroundColor: theme.border,
        },
        resultsMinimalText: {
            fontSize: 12,
            color: theme.textMuted,
            fontFamily: 'CairoMedium',
            backgroundColor: theme.background,
            paddingHorizontal: 8,
        },
        // Invoice Block
        invoiceWrapper: {
            marginBottom: 16,
            width: '100%',
            maxWidth: 700,
        },
        invoiceMetaHeader: {
            flexDirection: 'row',
            justifyContent: 'flex-end',
            alignItems: 'center',
            marginBottom: 8,
            paddingHorizontal: 4,
        },
        metaProfitText: {
            fontSize: 13,
            color: theme.primary,
            fontFamily: 'CairoMedium',
        },
        metaRightGroup: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
        },
        metaDateText: {
            fontSize: 13,
            color: theme.textMuted,
            fontFamily: 'CairoMedium',
        },
        invoiceBadgeNumber: {
            borderWidth: 1,
            borderColor: theme.primary,
            borderRadius: 6,
            paddingHorizontal: 8,
            paddingVertical: 1,
            backgroundColor: theme.surface,
        },
        invoiceBadgeNumberText: {
            fontSize: 13,
            color: theme.primary,
            fontFamily: 'CairoBold',
        },

        // Card Container
        invoiceCard: {
            backgroundColor: theme.surface,
            borderRadius: 16,
            padding: 12,
            borderWidth: 1,
            borderColor: theme.border,
        },
        cardHeaderRow: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 10,
        },
        badgeCodeBox: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: theme.primary,
            paddingHorizontal: 10,
            paddingVertical: 4,
            borderRadius: 6,
            gap: 6,
        },
        badgeCodeText: {
            color: '#FFFFFF',
            fontSize: 13,
            fontFamily: 'CairoBold',
        },
        totalPriceText: {
            fontSize: 13,
            color: theme.primary,
            fontFamily: 'CairoBold',
        },

        // Table
        tableContainer: {
            borderRadius: 10,
            overflow: 'hidden',
            gap: 4,
        },
        tableHeaderRow: {
            flexDirection: 'row',
            backgroundColor: theme.background,
            borderRadius: 8,
            paddingVertical: 6,
            paddingHorizontal: 4,
            alignItems: 'center',
        },
        tableCellHeader: {
            fontSize: 11,
            fontFamily: 'CairoBold',
            color: theme.primary,
            textAlign: 'center',
        },
        tableBodyRow: {
            flexDirection: 'row',
            backgroundColor: theme.background,
            borderRadius: 8,
            paddingVertical: 6,
            paddingHorizontal: 4,
            alignItems: 'center',
        },
        tableCellBody: {
            fontSize: 11,
            fontFamily: 'CairoMedium',
            color: theme.text,
            textAlign: 'center',
        },

        // Separator Line
        invoiceSeparator: {
            height: 1.5,
            backgroundColor: theme.border,
            width: '60%',
            alignSelf: 'center',
            marginTop: 20,
            borderRadius: 1,
        },

        stateBox: {
            width: '100%',
            maxWidth: 700,
            backgroundColor: theme.surface,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: theme.border,
            paddingVertical: 36,
            paddingHorizontal: 20,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            marginTop: 8,
        },
        stateText: {
            fontSize: 13,
            color: theme.textMuted,
            fontFamily: 'CairoMedium',
            textAlign: 'center',
        },
    });