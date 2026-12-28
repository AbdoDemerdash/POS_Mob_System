import React, { useState, useEffect } from 'react';
import { ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View, FlatList, Modal, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '@/context/ThemeContext';


import { getProductByCode, updateProductsQuantities } from '@/database/querys';



export default function EditQuantitiesScreen() {
    const router = useRouter();
    const { theme, mode } = useTheme();
    const styles = getStyles(theme);

    const [looding, setLooding] = useState(false);
    const [textError, setTextError] = useState('');
    const [showErrorModal, setShowErrorModal] = useState(false);

    const [operationType, setOperationType] = useState('add');

    const [selectedProduct, setSelectedProduct] = useState();

    const [quantityInput, setQuantityInput] = useState('1');
    const [codeSearchInput, setCodeSearchInput] = useState('');

    const [tableItems, setTableItems] = useState([]);


    const [totalQuantity, setTotalQuantity] = useState(0);
    const [totalWholesale, setTotalWholesale] = useState(0);

    useEffect(() => {
        getProduct()
    }, [codeSearchInput])

    useEffect(() => {
        const totals = tableItems.reduce((acc, item) => {
            const qty = Number(item.qty);
            const wholesale = Number(item.wholesale);

            acc.totalQuantity += qty;
            acc.totalWholesale += qty * wholesale;

            return acc;
        }, {
            totalQuantity: 0,
            totalWholesale: 0
        });

        setTotalQuantity(totals.totalQuantity);
        setTotalWholesale(totals.totalWholesale);

    }, [tableItems])

    const getProduct = async () => {
        try {
            const product = await getProductByCode(codeSearchInput);
            setSelectedProduct(product)

        } catch (error) {
            console.error('Error loading product data:', error);
        }
    };

    const deleteItem = (id) => {
        setTableItems((prev) => prev.filter((item) => item.id !== id));
    };

    const handleAddProduct = () => {
        if (!codeSearchInput.trim() || !quantityInput.trim() || Number(quantityInput) <= 0) {
            return;
        }

        if (!selectedProduct) {
            setTextError(codeSearchInput + '   |   ' +  'هذا الكود غير مسجل'   )
            setShowErrorModal(true)
            return;
        }

        const newItem = {
            id: Date.now().toString(),
            code: selectedProduct.code,
            name: selectedProduct.name,
            qty: quantityInput,
            wholesale: selectedProduct.wholesale_price,
            selling: selectedProduct.selling_price,
        };

        setTableItems((prev) => [...prev, newItem]);
        setCodeSearchInput('');
    };
    
    const handleSave = async () => {
        if (tableItems.length === 0) return;

        setLooding(true);

        try {
            const result = await updateProductsQuantities( tableItems, operationType,totalQuantity,totalWholesale );

            if (result) {
                setTextError('تم تعديل كميات المنتجات بنجاح');
                setShowErrorModal(true)
                setTableItems([]);
            } else {
                setTextError('لم يتم تعديل الكميات');
                setShowErrorModal(true)
            }

        } catch (error) {
            setTextError('لم يتم تعديل الكميات');
            setShowErrorModal(true)
        } finally {
            setLooding(false);
        }
    };

    const deleteAll = ()=>{
        setTableItems([])
    }

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar
                barStyle={mode === 'dark' ? 'light-content' : 'dark-content'}
                backgroundColor={theme.background}
            />

            <ScrollView
                contentContainerStyle={styles.scrollContainer}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                {/* Header */}
                <View style={styles.headerCard}>
                    <TouchableOpacity
                        style={styles.headerSection}
                        onPress={() => router.back()}
                        activeOpacity={0.7}
                    >
                        <Ionicons
                            name="arrow-back"
                            size={26}
                            color={theme.primary}
                        />
                    </TouchableOpacity>

                    <View style={styles.divider} />

                    <View style={styles.headerTitleSection}>
                        <Text style={styles.headerText}>
                            تعديل الكميات
                        </Text>
                    </View>

                    <View style={styles.divider} />

                    {
                        looding ?
                            <ActivityIndicator size={'small'} color={theme.primary} />
                            :
                            <TouchableOpacity
                                style={styles.headerSection}
                                onPress={handleSave}
                                activeOpacity={0.7}
                            >
                                <Text style={styles.headerSaveText}>حفظ</Text>
                            </TouchableOpacity>
                    }


                </View>

                {/* نوع العملية */}
                <View style={styles.cardContainer}>
                    <View style={styles.sectionHeader}>
                        <View style={styles.line} />
                        <Text style={styles.sectionTitle}>
                            تحديد نوع العملية
                        </Text>
                    </View>

                    <View style={styles.operationTabsRow}>
                        <TouchableOpacity
                            style={[styles.opTabButton, operationType === 'reduce' && styles.opTabButtonActive,]}
                            activeOpacity={0.8}
                            onPress={() => setOperationType('reduce')}
                        >
                            <Text style={[styles.opTabText, operationType === 'reduce' ? styles.opTabTextActive : styles.opTabTextInactive,]}>
                                تقليل كميات
                            </Text>

                            <Ionicons name="remove" size={22} color={operationType === 'reduce' ? '#FFFFFF' : theme.textMuted} />
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.opTabButton, operationType === 'add' && styles.opTabButtonActive,]}
                            activeOpacity={0.9}
                            onPress={() => setOperationType('add')}
                        >
                            <Text style={[styles.opTabText, operationType === 'add' ? styles.opTabTextActive : styles.opTabTextInactive,]}>
                                إضافة كميات
                            </Text>

                            <Ionicons name="add" size={22} color={operationType === 'add' ? '#FFFFFF' : theme.textMuted} />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* بيانات المنتج */}
                <View style={styles.productInputSectionCard}>
                    <View style={styles.sectionHeader}>
                        <View style={styles.line} />
                        <Text style={styles.sectionTitle}>
                            بيانات المنتج
                        </Text>
                    </View>

                    <View style={styles.productSelectBox}>
                        <Text
                            style={styles.productSelectText}
                            numberOfLines={1}
                        >
                            {selectedProduct?.name || 'اضف كود'}
                        </Text>
                    </View>

                    <View style={styles.productInputsRow}>
                        <TouchableOpacity
                            style={styles.addButtonPrimary}
                            activeOpacity={0.8}
                            onPress={handleAddProduct}
                        >
                            <Text style={styles.addButtonText}>إضافة</Text>
                        </TouchableOpacity>

                        <View style={styles.subInputContainer}>
                            <Text style={styles.subFieldLabel}>
                                الكمية
                            </Text>

                            <TextInput
                                style={styles.subTextInput}
                                value={quantityInput}
                                onChangeText={setQuantityInput}
                                keyboardType="numeric"
                                textAlign="center"
                                placeholder="00"
                                maxLength={5}
                                placeholderTextColor={theme.textMuted}
                                cursorColor={theme.primary}

                            />
                        </View>

                        <View style={styles.subInputContainer}>
                            <Text style={styles.subFieldLabel}>الكود</Text>

                            <TextInput
                                style={styles.subTextInput}
                                value={codeSearchInput}
                                onChangeText={setCodeSearchInput}
                                keyboardType="numeric"
                                textAlign="center"
                                placeholder="0000"
                                placeholderTextColor={theme.textMuted}
                                cursorColor={theme.primary}

                            />
                        </View>
                    </View>
                </View>

                {/* ملخص الكمية والسعر */}
                <View style={styles.infoSummaryRow}>
                    <View style={[styles.infoBoxItem, { flex: 0.7 }]}>
                        <Text style={styles.infoBoxValueText}>{totalQuantity}</Text>
                        <Text style={styles.infoBoxLabelText}>
                            الكمية
                        </Text>
                    </View>

                    <View style={styles.infoBoxItem}>
                        <Text style={styles.infoBoxValueText}>
                            {totalWholesale + '  LE'}

                        </Text>
                        <Text style={styles.infoBoxLabelText}>
                            سعر الجملة
                        </Text>
                    </View>
                </View>

                {/* جدول المنتجات */}
                <View style={styles.tableMainCard}>

                    <View style={styles.tableContent}>
                        {/* رأس الجدول */}
                        <View style={styles.tableHeaderRow}>
                            <View
                                style={[
                                    styles.tableHeaderCell,
                                    styles.deleteColumn,
                                ]}
                            >
                            <TouchableOpacity onLongPress={deleteAll}>
                                <Ionicons
                                    name="close"
                                    size={22}
                                    color={theme.danger}
                                />
                            </TouchableOpacity>
                            </View>

                            <Text
                                style={[
                                    styles.tableHeaderCell,
                                    styles.priceColumn,
                                ]}
                            >
                                س بيع
                            </Text>



                            <Text
                                style={[
                                    styles.tableHeaderCell,
                                    styles.quantityColumn,
                                ]}
                            >
                                كمية
                            </Text>


                            <Text
                                style={[
                                    styles.tableHeaderCell,
                                    styles.priceColumn,
                                ]}
                            >
                                جملة
                            </Text>

                            <Text
                                style={[
                                    styles.tableHeaderCell,
                                    styles.nameColumn,
                                ]}
                            >
                                اسم المنتج
                            </Text>

                            <Text
                                style={[
                                    styles.tableHeaderCell,
                                    styles.codeColumn,
                                ]}
                            >
                                الكود
                            </Text>
                        </View>

                        {/* صفوف الجدول */}
                        {tableItems.map((item) => (
                            <View
                                key={item.id}
                                style={styles.tableBodyRow}
                            >
                                <TouchableOpacity
                                    style={[
                                        styles.tableBodyCell,
                                        styles.deleteColumn,
                                    ]}
                                    onPress={() => deleteItem(item.id)}
                                    activeOpacity={0.7}
                                >
                                    <MaterialIcons
                                        name="delete-outline"
                                        size={20}
                                        color={theme.danger}
                                    />
                                </TouchableOpacity>

                                <Text
                                    style={[
                                        styles.tableBodyCell,
                                        styles.priceColumn,
                                    ]}
                                    numberOfLines={1}
                                >
                                    {item.selling}
                                </Text>

                                <Text
                                    style={[
                                        styles.tableBodyCell,
                                        styles.quantityColumn,
                                    ]}
                                    numberOfLines={1}
                                >
                                    {item.qty}
                                </Text>



                                <Text
                                    style={[
                                        styles.tableBodyCell,
                                        styles.priceColumn,
                                    ]}
                                    numberOfLines={1}
                                >
                                    {item.wholesale}
                                </Text>



                                <Text
                                    style={[
                                        styles.tableBodyCell,
                                        styles.nameColumn,
                                    ]}
                                    numberOfLines={1}
                                >
                                    {item.name}
                                </Text>

                                <Text
                                    style={[
                                        styles.tableBodyCell,
                                        styles.codeColumn,
                                    ]}
                                    numberOfLines={1}
                                >
                                    {item.code}
                                </Text>
                            </View>
                        ))}

                        {tableItems.length === 0 && (
                            <View style={styles.emptyState}>
                                <Text style={styles.emptyText}>
                                    لا توجد منتجات مضافة
                                </Text>
                            </View>
                        )}
                    </View>

                </View>

            </ScrollView>

            {/* لعرض الأخطاء والرسائل */}
            <Modal
                visible={showErrorModal}
                transparent
                animationType="slide"
                onRequestClose={() => setShowErrorModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <TouchableOpacity
                        style={styles.modalBackdrop}
                        activeOpacity={1}
                        onPress={() => setShowErrorModal(false)}
                    />

                    <View style={styles.errorModalContainer}>
                        <Text style={styles.errorModalText}>{textError}</Text>

                        <TouchableOpacity
                            style={styles.errorModalButton}
                            activeOpacity={0.8}
                            onPress={() => setShowErrorModal(false)}
                        >
                            <Text style={styles.errorModalButtonText}>حسناً</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

        </SafeAreaView>
    );
}

const getStyles = (theme) => {

    return StyleSheet.create({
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

        // Header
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
        headerText: {
            fontSize: 15,
            color: theme.text,
            fontFamily: 'CairoMedium',
        },
        headerSaveText: {
            color: theme.primary,
            fontSize: 15,
            fontFamily: 'CairoMedium',
        },

        divider: {
            width: 1,
            height: '80%',
            backgroundColor: theme.border,
        },

        // Operation card
        cardContainer: {
            width: '100%',
            maxWidth: 700,
            backgroundColor: theme.surface,
            borderRadius: 16,
            paddingHorizontal: 16,
            paddingVertical: 10,
            borderWidth: 1,
            borderColor: theme.border,
        },

        sectionHeader: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
        },

        line: {
            flex: 1,
            height: 1,
            backgroundColor: theme.border,
        },

        sectionTitle: {
            fontSize: 11,
            color: '#A7B0AA',
            fontFamily: 'CairoMedium',
            textAlign: 'right',
        },

        operationTabsRow: {
            flexDirection: 'row',
            gap: 10,
            marginTop: 10,
            borderRadius: 30,
            backgroundColor: theme.background,
        },

        opTabButton: {
            flex: 1,
            height: 40,
            borderRadius: 30,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 5,
            paddingHorizontal: 6,
            backgroundColor: theme.border,
        },

        opTabButtonActive: {
            backgroundColor: theme.primary,
        },

        opTabText: {
            fontSize: 13,
            fontFamily: 'CairoMedium',
        },

        opTabTextActive: {
            color: '#FFFFFF',
        },

        opTabTextInactive: {
            color: theme.textMuted,
        },

        // Product information
        productInputSectionCard: {
            width: '100%',
            maxWidth: 700,
            borderWidth: 1,
            borderColor: theme.border,
            borderRadius: 16,
            paddingHorizontal: 16,
            paddingVertical: 10,
            backgroundColor: theme.surface,
            marginBottom: 16,
            marginTop: 10,
        },

        productSelectBox: {
            height: 40,
            borderRadius: 30,
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: theme.background,
            marginTop: 10,
            paddingHorizontal: 12,
        },

        productSelectText: {
            fontSize: 14,
            fontFamily: 'CairoMedium',
            color: theme.primary,
        },

        productInputsRow: {
            flexDirection: 'row',
            gap: 10,
            alignItems: 'center',
            marginTop: 14,
        },

        addButtonPrimary: {
            flex: 1,
            height: 45,
            backgroundColor: theme.primary,
            borderRadius: 12,
            justifyContent: 'center',
            alignItems: 'center',
        },

        addButtonText: {
            color: '#FFFFFF',
            fontSize: 14,
            fontFamily: 'CairoBold',
        },

        subInputContainer: {
            flex: 1,
            position: 'relative',
        },

        subFieldLabel: {
            position: 'absolute',
            top: -12,
            right: 10,
            backgroundColor: theme.surface,
            fontSize: 11,
            paddingHorizontal: 4,
            fontFamily: 'CairoMedium',
            color: theme.primary,
            zIndex: 1,
        },

        subTextInput: {
            height: 45,
            borderWidth: 1.5,
            borderColor: theme.primary,
            borderRadius: 12,
            fontSize: 14,
            fontFamily: 'CairoBold',
            color: theme.text,
            backgroundColor: theme.surface,
            paddingVertical: 0,
            textAlign: 'center',
            textAlignVertical: 'center',
            includeFontPadding: false,
        },

        // Summary
        infoSummaryRow: {
            flexDirection: 'row',
            gap: 10,
            marginBottom: 16,
            width: '100%',
            maxWidth: 700,
            borderRadius: 16,
            paddingHorizontal: 10,
            paddingVertical: 10,
            borderWidth: 1,
            backgroundColor: theme.surface,
            borderColor: theme.border,
        },

        infoBoxItem: {
            flex: 1,
            height: 45,
            borderWidth: 1,
            borderColor: theme.primary,
            borderRadius: 12,
            flexDirection: 'row',
            justifyContent: 'space-around',
            alignItems: 'center',
            backgroundColor: theme.surface,
        },

        infoBoxValueText: {
            fontSize: 13,
            fontFamily: 'CairoBold',
            color: theme.primary,
        },

        infoBoxLabelText: {
            fontSize: 13,
            fontFamily: 'CairoMedium',
            color: theme.primary,
        },

        // Table
        tableMainCard: {
            width: '100%',
            maxWidth: 700,
            backgroundColor: theme.surface,
            borderRadius: 16,
            padding: 10,
            borderWidth: 1,
            borderColor: theme.border,
        },

        tableContent: {
            gap: 10,
        },

        tableHeaderRow: {
            flexDirection: 'row',
            backgroundColor: theme.background,
            borderRadius: 10,
            alignItems: 'center',
            justifyContent: 'space-between',
            overflow: 'hidden',
        },

        tableBodyRow: {
            flexDirection: 'row',
            backgroundColor: theme.background,
            borderRadius: 10,
            alignItems: 'center',
            justifyContent: 'space-between',
            overflow: 'hidden',
            paddingVertical: 2,
        },

        tableHeaderCell: {
            justifyContent: 'center',
            alignItems: 'center',
            color: theme.primary,
            fontSize: 11,
            fontFamily: 'CairoBold',
            textAlign: 'center',
            paddingVertical: 3,

        },

        tableBodyCell: {
            paddingVertical: 3,
            justifyContent: 'center',
            alignItems: 'center',
            color: theme.text,
            fontSize: 11,
            fontFamily: 'CairoMedium',
            textAlign: 'center',
            textAlignVertical: 'center',
        },

        deleteColumn: {
            textAlign: 'center',
            marginLeft: 4,
        },

        priceColumn: {
            width: 45,
            textAlign: 'center',

        },

        quantityColumn: {
            width: 35,
            textAlign: 'center',

        },

        nameColumn: {
            width: 80,
            textAlign: 'center',
        },

        codeColumn: {
            width: 50,
            textAlign: 'center',
            marginRight: 4,
        },

        emptyState: {
            minHeight: 90,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: theme.background,
            borderRadius: 10,
        },

        emptyText: {
            color: theme.textMuted,
            fontSize: 14,
            fontFamily: 'CairoMedium',
        },
        modalOverlay: {
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
        },
        modalBackdrop: {
            backgroundColor: theme.overlay || 'rgba(0,0,0,0.5)',
        },

        errorModalContainer: {
            width: '85%',
            maxWidth: 380,
            backgroundColor: theme.surface,
            borderRadius: 20,
            padding: 24,
            alignItems: 'center',
            elevation: 10,
            shadowColor: '#000',
            shadowOpacity: 0.2,
            shadowRadius: 10,
            shadowOffset: { width: 0, height: 4 },
            zIndex: 10,
        },
        errorModalText: {
            fontSize: 16,
            fontFamily: 'CairoMedium',
            color: theme.text,
            textAlign: 'center',
            marginBottom: 20,
            lineHeight: 24,
        },
        errorModalButton: {
            width: '100%',
            height: 48,
            backgroundColor: theme.primary,
            borderRadius: 12,
            justifyContent: 'center',
            alignItems: 'center',
        },
        errorModalButtonText: {
            color: '#FFFFFF',
            fontSize: 16,
            fontFamily: 'CairoBold',
        },
    });
};
