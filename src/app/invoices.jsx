import React, { useState, useRef, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, StatusBar, Linking, Modal, TextInput, FlatList, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import ViewShot from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';

import { getSalesOrReturnRows, getStoreInfo } from '../database/querys';

const formatMoney = (val = 0) =>
    Number(val || 0).toLocaleString('en-US', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    });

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

export default function InvoicesScreen() {
    const router = useRouter();
    const { type } = useLocalSearchParams();
    const { theme, mode } = useTheme();
    const styles = getStyles(theme);

    const [invoiceType, setInvoiceType] = useState(type || 'sales'); // 'sales' أو 'returns'
    const [isFilterVisible, setIsFilterVisible] = useState(false);

    const viewShotRefs = useRef({});

    const [loading, setLoading] = useState(false);

    const [storeData, setStoreData] = useState({});

    const [invoices, setInvoices] = useState([]);

    const mapInvoices = (rows) => {
        if (!Array.isArray(rows)) return [];

        return rows.map((row) => {
            const items = JSON.parse(row.items_json);

            return {
                id: row.id,
                type: invoiceType == 'sales' ? 'فاتورة مبيعات ' : 'فاتورة مرتجعات ',
                customerName: row.customer_name,
                phone: row.customer_phone,
                date: formatTimestamp(row.created_at),
                invoiceNumber: row.id,
                total: (+row.net_price + +row.discount_value),
                discount: row.discount_value,
                totalQty: row.total_qty,
                netAmount: row.net_price,

                items: items.map((item, index) => ({
                    id: String(`${row.id}-${index}`),
                    code: String(item.code ?? ''),
                    name: String(item.name ?? ''),
                    qty: String(item.qty ?? ''),
                    price: item.price,
                    total: (+item.price * +item.qty),
                })),
            };

        });
    };

    const getInvoices = async (invoiceType) => {
        setLoading(true);

        try {
            const infoRows = await getStoreInfo();
            const infoRowsObj = {};
            infoRows.forEach(row => {
                infoRowsObj[row.key] = row.value;
            });
            setStoreData(prev => ({ ...infoRowsObj }));

            const Invoices = await getSalesOrReturnRows(invoiceType);
            const formattedInvoices = mapInvoices(Invoices);
            setInvoices(formattedInvoices);
        } catch (error) {
            console.error('Error loading Invoices data:', error);
            setInvoices([]);

        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        getInvoices(invoiceType);
    }, [invoiceType]);



    const [searchQuery, setSearchQuery] = useState('');
    const [searchCategory, setSearchCategory] = useState('all'); // 'all' | 'name' | 'phone' | 'invoiceNumber' | 'amount'

    const filteredInvoices = invoices.filter((inv) => {
        const cleanQuery = searchQuery.trim().toLowerCase().replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d).toString())
        if (!cleanQuery) return true;

        const matchName = inv.customerName.toLowerCase().includes(cleanQuery);
        const matchPhone = inv.phone.includes(cleanQuery);
        const matchInvoiceNumber = inv.invoiceNumber.toString() == cleanQuery;
        const matchAmount = inv.netAmount.toString().includes(cleanQuery)

        switch (searchCategory) {
            case 'name':
                return matchName;
            case 'phone':
                return matchPhone;
            case 'invoiceNumber':
                return matchInvoiceNumber;
            case 'amount':
                return matchAmount;
            default:
                return matchName || matchPhone || matchInvoiceNumber || matchAmount;
        }
    });

    const handleOpenWhatsApp = async (phone) => {
        try {

            let cleaned = String(phone).trim().replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^\d]/g, '');

            const message = storeData.whatsapp_msg || '';

            const encodedMessage = encodeURIComponent(message);
            const url = `whatsapp://send?phone=20${cleaned.slice(1)}&text=${encodedMessage}`;

            await Linking.openURL(url);

        } catch (error) {
            setTextError('تعذر فتح تطبيق الواتساب');
            setShowErrorModal(true);
        }
    };

    const handleDownloadInvoice = async (invoiceId) => {
        try {
            const ref = viewShotRefs.current[invoiceId];
            const uri = await ref.capture();

            if (!ref || !ref.capture) {
                setTextError('تعذر التقاط صورة الفاتورة');
                setShowErrorModal(true);
                return;
            }

            if (!(await Sharing.isAvailableAsync())) {
                setTextError('خاصية المشاركة والحفظ غير متوفرة على هذا الجهاز');
                setShowErrorModal(true);
                return;
            }

            await Sharing.shareAsync(uri, {
                dialogTitle: 'حفظ أو مشاركة الفاتورة',
                mimeType: 'image/png',
                UTI: 'invoice.png',
            });


        } catch (error) {
            setTextError('حدث خطأ أثناء حفظ الفاتورة كصورة');
            setShowErrorModal(true);
        }
    };

    const renderInvoiceItem = ({ item: inv }) => (

        <View style={styles.invoiceOuterContainer}>
            {/* أزرار الواتساب والتنزيل في أعلى الفاتورة */}
            <View style={styles.externalActionsRow}>

                {
                    inv.phone && (
                        <TouchableOpacity
                            style={[styles.actionBtn, styles.whatsappBtn]}
                            activeOpacity={0.8}
                            onPress={() => handleOpenWhatsApp(inv.phone)}
                        >
                            <Ionicons name="logo-whatsapp" size={18} color={theme.primary} />
                            <Text style={styles.whatsappText}>محادثة واتساب</Text>
                        </TouchableOpacity>
                    )
                }


                <TouchableOpacity
                    style={[styles.actionBtn, styles.downloadBtn]}
                    activeOpacity={0.8}
                    onPress={() => handleDownloadInvoice(inv.id)}
                >
                    <Ionicons name="share-social-outline" size={18} color={theme.primary} />
                    <Text style={[styles.whatsappText]}>مشاركة الفاتورة</Text>
                </TouchableOpacity>
            </View>

            {/* كارد الفاتورة المغلف بـ ViewShot ليتم حفظه بدقة */}
            <ViewShot
                ref={(el) => (viewShotRefs.current[inv.id] = el)}
                options={{ format: 'png', quality: 1.0 }}
                style={styles.invoiceCard}
            >
                <View style={styles.storeInfoContainer}>
                    <Text style={styles.storeNameText}>{storeData.shop_name}</Text>
                    <Text style={styles.invoiceTypeText}>{inv.type} {inv.invoiceNumber}</Text>
                    <Text style={styles.invoiceDateText}>{inv.date}</Text>
                </View>

                {
                    (inv.customerName || inv.phone) && (

                        <View style={styles.customerInfoRow}>
                            <View style={styles.summaryItem}>
                                <Text style={styles.customerText}>{inv.customerName}</Text>
                            </View>
                            <View style={styles.summaryDivider} />
                            <View style={styles.summaryItem}>
                                <Text style={styles.customerText}>{inv.phone}</Text>
                            </View>
                        </View>
                    )
                }


                <View style={styles.tableContainer}>
                    <View style={styles.tableHeader}>
                        <Text style={[styles.tableHeaderCell, { flex: 1.1 }]}>إجمالي</Text>
                        <Text style={[styles.tableHeaderCell, { flex: 1 }]}>السعر</Text>
                        <Text style={[styles.tableHeaderCell, { flex: 0.8 }]}>الكمية</Text>
                        <Text style={[styles.tableHeaderCell, { flex: 1.8 }]}>اسم المنتج</Text>
                    </View>

                    {inv.items.map((prod, index) => (
                        <View key={prod.id} style={[styles.tableRow, index % 2 === 1 && styles.tableRowAlternate]}>
                            <Text style={[styles.tableCell, { flex: 1.1 }]}>{prod.total}</Text>
                            <Text style={[styles.tableCell, { flex: 1 }]}>{prod.price}</Text>
                            <Text style={[styles.tableCell, { flex: 0.8 }]}>{prod.qty}</Text>
                            <Text style={[styles.tableCell, { flex: 1.8 }]} numberOfLines={1}>{prod.name}</Text>
                        </View>
                    ))}
                </View>

                <View style={styles.summaryFooterBox}>
                    <View style={styles.summaryItem}>
                        <Text style={styles.summaryLabel}>الإجمالي</Text>
                        <Text style={styles.summaryValue}>{formatMoney(inv.total)}</Text>
                    </View>
                    <View style={styles.summaryDivider} />
                    <View style={styles.summaryItem}>
                        <Text style={styles.summaryLabel}>الخصم</Text>
                        <Text style={styles.summaryValue}>{formatMoney(inv.discount)}</Text>
                    </View>
                    <View style={styles.summaryDivider} />
                    <View style={styles.summaryItem}>
                        <Text style={styles.summaryLabel}>الكمية</Text>
                        <Text style={styles.summaryValue}>{formatMoney(inv.totalQty)}</Text>
                    </View>
                </View>

                <View style={styles.requiredBox}>
                    <Text style={styles.requiredText}>{formatMoney(inv.netAmount)} ج.م</Text>
                </View>



                {
                    (storeData.invoice_note) && (

                        <View style={styles.footerTextContainer}>
                            <Text style={styles.footerText}>{storeData.invoice_note}</Text>
                        </View>
                    )
                }

            </ViewShot>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar
                barStyle={mode === 'dark' ? 'light-content' : 'dark-content'}
                backgroundColor={theme.background}
            />



            <View style={styles.scrollContainer}>

                {/* Header Top Bar */}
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
                        <Text style={styles.headerText}>سجل الفواتير</Text>
                    </View>

                    <View style={styles.divider} />

                    <TouchableOpacity
                        style={styles.headerIconBtn}
                        onPress={() => setIsFilterVisible(true)}
                        activeOpacity={0.7}
                    >
                        <Ionicons
                            name="search"
                            size={22}
                            color={theme.primary}
                        />
                    </TouchableOpacity>
                </View>

                <FlatList
                    data={filteredInvoices}
                    keyExtractor={(item) => item.id}
                    renderItem={renderInvoiceItem}
                    showsVerticalScrollIndicator={false}
                    ListHeaderComponent={
                        <>
                            {/* Tabs Container */}
                            <View style={styles.tabBarContainer}>
                                <TouchableOpacity
                                    style={[
                                        styles.tabButton,
                                        invoiceType === 'returns' && styles.activeTabButtonReduce
                                    ]}
                                    activeOpacity={0.8}
                                    onPress={() => setInvoiceType('returns')}
                                >
                                    <Ionicons
                                        name="remove"
                                        size={18}
                                        color={invoiceType === 'returns' ? '#FFFFFF' : theme.textMuted}
                                    />
                                    <Text style={[
                                        styles.tabText,
                                        invoiceType === 'returns' ? styles.activeTabText : { color: theme.textMuted }
                                    ]}>
                                        فواتير المرتجعات
                                    </Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={[
                                        styles.tabButton,
                                        invoiceType === 'sales' && styles.activeTabButtonAdd
                                    ]}
                                    activeOpacity={0.8}
                                    onPress={() => setInvoiceType('sales')}
                                >
                                    <Ionicons
                                        name="add"
                                        size={18}
                                        color={invoiceType === 'sales' ? '#FFFFFF' : theme.textMuted}
                                    />
                                    <Text style={[
                                        styles.tabText,
                                        invoiceType === 'sales' ? styles.activeTabText : { color: theme.textMuted }
                                    ]}>
                                        فواتير مبيعات
                                    </Text>
                                </TouchableOpacity>
                            </View>

                            {/* عدد النتائج */}
                            <View style={styles.resultsMinimalRow}>
                                <View style={styles.resultsLine} />
                                {
                                    loading ? (<Text style={styles.resultsMinimalText}>جاري تحميل الفواتير...</Text>) : (<Text style={styles.resultsMinimalText}>  عرض {filteredInvoices.length} فاتورة مسجلة </Text>)
                                }
                                <View style={styles.resultsLine} />
                            </View>

                        </>
                    }
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            {!loading && (
                                <>
                                    <Ionicons name="document-text-outline" size={48} color={theme.textMuted} />
                                    <Text style={styles.emptyText}>لا توجد فواتير </Text>
                                </>
                            )}


                        </View>
                    }
                />

            </View>

            {/* 🔍 Modal البحث المطور */}
            <Modal
                visible={isFilterVisible}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setIsFilterVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>بحث عن فاتورة</Text>
                            <TouchableOpacity onPress={() => setIsFilterVisible(false)}>
                                <Ionicons name="close" size={22} color={theme.text} />
                            </TouchableOpacity>
                        </View>

                        {/* أزرار تحديد نوع البحث */}
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.filterChipsRow}
                        >
                            {[
                                { id: 'all', label: 'الكل' },
                                { id: 'name', label: 'الاسم' },
                                { id: 'phone', label: 'الهاتف' },
                                { id: 'invoiceNumber', label: 'رقم الفاتورة' },
                                { id: 'amount', label: 'القيمة' },
                            ].map((item) => {
                                const isActive = searchCategory === item.id;
                                return (
                                    <TouchableOpacity
                                        key={item.id}
                                        style={[
                                            styles.filterChip,
                                            isActive && { backgroundColor: theme.primary, borderColor: theme.primary }
                                        ]}
                                        onPress={() => setSearchCategory(item.id)}
                                    >
                                        <Text
                                            style={[
                                                styles.filterChipText,
                                                isActive && { color: '#FFFFFF', fontFamily: 'CairoBold' }
                                            ]}
                                        >
                                            {item.label}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </ScrollView>

                        <View style={styles.searchBox}>
                            <Ionicons name="search" size={18} color={theme.textMuted} style={{ marginLeft: 8 }} />
                            <TextInput
                                style={styles.searchInput}
                                placeholder={
                                    searchCategory === 'name' ? 'اكتب اسم العميل...' :
                                        searchCategory === 'phone' ? 'اكتب رقم الهاتف...' :
                                            searchCategory === 'invoiceNumber' ? 'اكتب رقم الفاتورة...' :
                                                searchCategory === 'amount' ? 'اكتب قيمة الفاتورة...' :
                                                    'ابحث بالاسم، الهاتف، رقم الفاتورة، أو القيمة...'
                                }
                                placeholderTextColor={theme.textMuted}
                                value={searchQuery}
                                onChangeText={setSearchQuery}
                                keyboardType={
                                    ['phone', 'invoiceNumber', 'amount'].includes(searchCategory)
                                        ? 'numeric'
                                        : 'default'
                                }
                                autoFocus={true}
                            />
                            {searchQuery.length > 0 && (
                                <TouchableOpacity onPress={() => setSearchQuery('')}>
                                    <Ionicons name="close-circle" size={18} color={theme.textMuted} />
                                </TouchableOpacity>
                            )}
                        </View>

                        <View style={styles.modalActionsRow}>
                            {searchQuery.length > 0 && (
                                <TouchableOpacity
                                    style={styles.modalResetBtn}
                                    onPress={() => {
                                        setSearchQuery('');
                                        setSearchCategory('all');
                                    }}
                                >
                                    <Text style={styles.modalResetBtnText}>إعادة ضبط</Text>
                                </TouchableOpacity>
                            )}

                            <TouchableOpacity
                                style={[styles.modalSearchBtn, { flex: 1 }]}
                                onPress={() => setIsFilterVisible(false)}
                            >
                                <Text style={styles.modalSearchBtnText}>عرض النتائج ({filteredInvoices.length})</Text>
                            </TouchableOpacity>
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
            paddingTop: 12,
            marginBottom: 60,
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

        },
        headerIconBtn: {
            padding: 4,
        },
        headerTitleContainer: {
            alignItems: 'center',
        },
        headerText: {
            fontSize: 14,
            color: theme.text,
            fontFamily: 'CairoBold',
        },
        divider: {
            width: 1,
            height: '70%',
            backgroundColor: theme.border,
        },
        tabBarContainer: {
            flexDirection: 'row',
            backgroundColor: theme.border + '60',
            borderRadius: 30,
            padding: 4,
            marginBottom: 16,
            gap: 6,
            width: '100%',
            maxWidth: 420,
        },
        tabButton: {
            flex: 1,
            height: 38,
            borderRadius: 30,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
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
        resultsMinimalRow: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 16,
            width: '100%',
            maxWidth: 420,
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
            color: theme.textMuted || theme.text,
            fontFamily: 'CairoMedium',
            backgroundColor: theme.background,
            paddingHorizontal: 8,
        },
        invoiceOuterContainer: {
            width: '100%',
            maxWidth: 420,
            marginBottom: 24,
        },
        externalActionsRow: {
            flexDirection: 'row-reverse',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 7,
            paddingHorizontal: 4,
        },
        actionBtn: {
            flexDirection: 'row-reverse',
            alignItems: 'center',
            backgroundColor: theme.surface,
            borderWidth: 1,
            borderColor: theme.border,
            borderRadius: 12,
            paddingHorizontal: 12,
            paddingVertical: 8,
            gap: 8,
        },
        whatsappBtn: {
            borderColor: theme.primary + '40',
            backgroundColor: theme.primary + '08',
        },
        downloadBtn: {
            borderColor: theme.primary + '40',
            backgroundColor: theme.primary + '08',
        },
        whatsappText: {
            fontSize: 12,
            color: theme.primary,
            fontFamily: 'CairoBold',
        },
        invoiceCard: {
            width: '100%',
            borderWidth: 1.5,
            borderColor: theme.border,
            borderRadius: 20,
            backgroundColor: theme.surface,
            padding: 16,
            position: 'relative',
        },
        storeInfoContainer: {
            alignItems: 'center',
            marginBottom: 15,
        },
        storeNameText: {
            fontSize: 27,
            color: theme.primary,
            fontFamily: 'CairoBold',
            textAlign: 'center',
        },
        invoiceTypeText: {
            fontSize: 11,
            color: theme.text,
            fontFamily: 'CairoMedium',
            textAlign: 'center'
        },
        invoiceDateText: {
            fontSize: 11,
            color: theme.textMuted,
            fontFamily: 'CairoMedium',
            textAlign: 'center'
        },
        customerInfoRow: {
            flexDirection: 'row-reverse',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 18,
        },
        customerText: {
            fontSize: 12,
            color: theme.text,
            fontFamily: 'CairoBold',
        },
        tableContainer: {
            borderWidth: 1,
            borderColor: theme.border,
            borderRadius: 12,
            overflow: 'hidden',
            marginBottom: 12,
            backgroundColor: theme.background,
        },
        tableHeader: {
            flexDirection: 'row',
            backgroundColor: theme.surface,
            borderBottomWidth: 1,
            borderBottomColor: theme.border,
            paddingVertical: 8,
            paddingHorizontal: 6,
        },
        tableHeaderCell: {
            textAlign: 'center',
            fontFamily: 'CairoBold',
            color: theme.primary,
            fontSize: 11,
        },
        tableRow: {
            flexDirection: 'row',
            paddingVertical: 8,
            paddingHorizontal: 6,
            alignItems: 'center',
            borderBottomWidth: 0.5,
            borderBottomColor: theme.border + '50',
        },
        tableRowAlternate: {
            backgroundColor: theme.surface,
        },
        tableCell: {
            textAlign: 'center',
            fontSize: 11,
            color: theme.text,
            fontFamily: 'CairoMedium',
        },
        summaryFooterBox: {
            flexDirection: 'row-reverse',
            justifyContent: 'space-between',
            alignItems: 'center',
            backgroundColor: theme.surface,
            borderRadius: 12,
            paddingVertical: 8,
            paddingHorizontal: 12,
            marginBottom: 12,
            borderWidth: 1,
            borderColor: theme.border,
        },
        summaryItem: {
            flex: 1,
            alignItems: 'center',
        },
        summaryLabel: {
            fontSize: 12,
            color: theme.textMuted,
            fontFamily: 'CairoMedium',
        },
        summaryValue: {
            fontSize: 13,
            color: theme.primary,
            fontFamily: 'CairoMedium',
        },
        summaryDivider: {
            width: 1,
            height: '70%',
            backgroundColor: theme.border,
        },
        requiredBox: {
            borderRadius: 14,
            paddingVertical: 12,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 12,
            borderWidth: 1,
            borderColor: theme.primary,
            backgroundColor: theme.primary + '10',
        },
        requiredText: {
            fontSize: 16,
            color: theme.primary,
            fontFamily: 'CairoBold',
        },
        footerTextContainer: {
            alignItems: 'center',
            justifyContent: 'center',
            paddingTop: 6,
            borderTopWidth: 1,
            borderTopColor: theme.border + '50',
        },
        footerText: {
            fontSize: 11,
            color: theme.textMuted,
            fontFamily: 'CairoBold',
            opacity: 0.8,
        },
        emptyContainer: {
            alignItems: 'center',
            justifyContent: 'center',
            paddingVertical: 40,
        },
        emptyText: {
            fontSize: 13,
            color: theme.textMuted,
            fontFamily: 'CairoMedium',
            marginTop: 8,
        },
        modalOverlay: {
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.2)',
            justifyContent: 'center',
            alignItems: 'center',
            paddingHorizontal: 16,
        },
        modalContent: {
            width: '100%',
            maxWidth: 400,
            backgroundColor: theme.surface,
            borderRadius: 20,
            padding: 20,
            borderWidth: 1,
            borderColor: theme.border,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.1,
            shadowRadius: 10,
            elevation: 5,
        },
        modalHeader: {
            flexDirection: 'row-reverse',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 16,
        },
        modalTitle: {
            fontSize: 16,
            color: theme.text,
            fontFamily: 'CairoBold',
        },
        searchBox: {
            flexDirection: 'row-reverse',
            alignItems: 'center',
            backgroundColor: theme.background,
            borderWidth: 1,
            borderColor: theme.border,
            borderRadius: 12,
            paddingHorizontal: 12,
            height: 46,
            marginBottom: 16,
        },
        searchInput: {
            flex: 1,
            fontSize: 13,
            color: theme.text,
            fontFamily: 'CairoMedium',
            textAlign: 'right',
        },
        modalSearchBtn: {
            backgroundColor: theme.primary,
            borderRadius: 12,
            height: 44,
            alignItems: 'center',
            justifyContent: 'center',
        },
        modalSearchBtnText: {
            color: '#FFFFFF',
            fontSize: 14,
            fontFamily: 'CairoBold',
        },
        filterChipsRow: {
            flexDirection: 'row-reverse',
            gap: 8,
            marginBottom: 14,
            paddingVertical: 2,
        },
        filterChip: {
            paddingHorizontal: 12,
            paddingVertical: 6,
            borderRadius: 20,
            borderWidth: 1,
            borderColor: theme.border,
            backgroundColor: theme.background,
        },
        filterChipText: {
            fontSize: 12,
            color: theme.text,
            fontFamily: 'CairoMedium',
        },
        modalActionsRow: {
            flexDirection: 'row-reverse',
            gap: 10,
            alignItems: 'center',
        },
        modalResetBtn: {
            paddingHorizontal: 14,
            height: 44,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: theme.border,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: theme.background,
        },
        modalResetBtnText: {
            fontSize: 13,
            color: theme.textMuted,
            fontFamily: 'CairoBold',
        },

    });