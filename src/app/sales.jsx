import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView, StatusBar, FlatList, Modal, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons, Feather } from '@expo/vector-icons';
import { CameraView, Camera } from 'expo-camera';
import { useTheme } from '../context/ThemeContext';

import { getProductByCode, saveSale } from '../database/querys';

const formatMoney = (val = 0) =>
    Number(val || 0).toLocaleString('en-US', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    });
    
export default function SalesScreen() {
    const router = useRouter();
    const { theme, mode } = useTheme();
    const styles = getStyles(theme);

    const [textError, setTextError] = useState('');
    const [showErrorModal, setShowErrorModal] = useState(false);

    const [phone, setPhone] = useState('');
    const [customerName, setCustomerName] = useState('');

    const [productCode, setProductCode] = useState('');
    const [quantity, setQuantity] = useState('1');

    const [hasPermission, setHasPermission] = useState(null);
    const [isCameraActive, setIsCameraActive] = useState(false);
    const [scanned, setScanned] = useState(false);

    useEffect(() => {
        const getCameraPermissions = async () => {
            const { status } = await Camera.requestCameraPermissionsAsync();
            setHasPermission(status === 'granted');
        };
        getCameraPermissions();
    }, []);

    const handleToggleCamera = () => {
        if (hasPermission === false) {
            alert('لم يتم منح صلاحية استخدام الكاميرا.');
            return;
        }
        setScanned(false);
        setIsCameraActive(!isCameraActive);
    };

    const handleBarCodeScanned = ({ data }) => {
        setScanned(true);
        setProductCode(data);
        setIsCameraActive(false);
    };

    // حقلان للخصم: قيمة ثابتة ونسبة مئوية + تتبع آخر حقل تم تعديله
    const [discountValue, setDiscountValue] = useState('');
    const [discountPercent, setDiscountPercent] = useState('');
    const [lastEditedDiscount, setLastEditedDiscount] = useState(null); // 'value' | 'percent' | null

    const [totalQty, setTotalQty] = useState(0);

    const [totalProfit, setTotalProfit] = useState(0);

    const [totalPrice, setTotalPrice] = useState(0);
    const [totalPriceAD, setTotalPriceAD] = useState(0);
    const [items, setItems] = useState([]);

    const handleAddProduct = async () => {
        if (!productCode.trim()) {
            setTextError('الرجاء إدخال أو مسح كود المنتج أولاً!');
            setShowErrorModal(true);
            return;
        }

        if (!quantity.trim() || +quantity <= 0) {
            setTextError('اقل كميه 1');
            setShowErrorModal(true);
            return;
        }

        let broduct = await getProductByCode(productCode.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d).toString()));

        if (broduct) {
            setItems((prevItems) => {
                const existingIndex = prevItems.findIndex((item) => item.id === broduct.id);

                if (existingIndex > -1) {
                    const updatedItems = [...prevItems];
                    const existing = updatedItems[existingIndex];
                    const newQty = (+existing.qty + +quantity);

                    updatedItems[existingIndex] = {
                        ...existing,
                        qty: newQty,
                    };

                    return updatedItems;
                }

                const newItem = {
                    id: broduct.id,
                    code: broduct.code,
                    name: broduct.name,
                    qty: Number(quantity),
                    price: Number(broduct.selling_price) || 0,
                    profit: Number(broduct.profit_margin) || 0,
                };
                return [newItem, ...prevItems];
            });
            setProductCode('');
            setQuantity('1');
        } else {
            setTextError(productCode + "  |  " + 'كود المنتج غير مدرج في قاعده البينات ');
            setShowErrorModal(true);
        }
    };

    const handleDeleteItem = (id) => {
        setItems(items.filter(item => item.id !== id));
    };

    useEffect(() => {
        const summary = items.reduce(
            (acc, item) => {
                const qty = Number(item.qty) || 0;
                const price = Number(item.price) || 0;
                const profit = Number(item.profit) || 0;

                acc.qty += qty;
                acc.price += qty * price;
                acc.profit += qty * profit;

                return acc;
            },
            { qty: 0, price: 0, profit: 0 }
        );

        setTotalQty(summary.qty);
        setTotalPrice(summary.price);
        setTotalProfit(summary.profit);
    }, [items]);

    useEffect(() => {
        const basePrice = Number(totalPrice) || 0;

        if (basePrice <= 0) {
            setTotalPriceAD(0);
            setTotalProfit(0);
            setDiscountValue('');
            setDiscountPercent('');
            return;
        }

        const maxAllowedDiscount = basePrice * 0.5;

        if (lastEditedDiscount === 'value') {
            if (discountValue === '' || discountValue === '.') {
                setDiscountPercent('');
                setTotalPriceAD(basePrice);
                return;
            }

            const numVal = Number(discountValue);
            if (Number.isNaN(numVal) || numVal < 0) {
                setDiscountValue('');
                return;
            }

            if (numVal > maxAllowedDiscount) {
                setTextError('اقصي قيمه للخصم 50 ٪');
                setShowErrorModal(true);
                setDiscountValue('');
                setDiscountPercent('');
                setTotalPriceAD(basePrice);
                return;
            }

            const calcPercent = ((numVal / basePrice) * 100).toFixed(1).replace(/\.0$/, '');
            if (discountPercent !== calcPercent) {
                setDiscountPercent(calcPercent);
            }

            const finalPrice = Number((basePrice - numVal).toFixed(2));
            setTotalPriceAD(finalPrice);

        } else if (lastEditedDiscount === 'percent') {
            if (discountPercent === '' || discountPercent === '.') {
                setDiscountValue('');
                setTotalPriceAD(basePrice);
                return;
            }

            const numPercent = Number(discountPercent);
            if (Number.isNaN(numPercent) || numPercent < 0) {
                setDiscountPercent('');
                return;
            }

            if (numPercent > 50) {
                setTextError('اقصي قيمه للخصم 50 ٪');
                setShowErrorModal(true);
                setDiscountPercent('');
                setDiscountValue('');
                setTotalPriceAD(basePrice);
                return;
            }

            const calcVal = Number(((numPercent / 100) * basePrice).toFixed(2));
            const formattedVal = String(calcVal);
            if (discountValue !== formattedVal) {
                setDiscountValue(formattedVal);
            }

            const finalPrice = Number((basePrice - calcVal).toFixed(2));
            setTotalPriceAD(finalPrice);
        } else {
            setTotalPriceAD(basePrice);
        }
    }, [totalPrice, discountValue, discountPercent, lastEditedDiscount]);

    const handleChangeDiscountValue = (val) => {
        setLastEditedDiscount('value');
        setDiscountValue(val);
    };

    const handleChangeDiscountPercent = (pct) => {
        setLastEditedDiscount('percent');
        setDiscountPercent(pct);
    };

    const [looding, setLooding] = useState(false);

    const handelSave = async () => {

        if (items.length === 0) {
            setTextError('لا يمكن حفظ الفاتوره بدون منتجات');
            setShowErrorModal(true);
            return;
        }

        setLooding(true);

        try {
            const result = await saveSale(customerName, phone, items, totalQty, discountValue, totalPriceAD, (  totalProfit - discountValue));

            if (result) {
                setItems([]);
                setCustomerName('');
                setPhone('');
                setDiscountValue('');
                setDiscountPercent('');
                setLastEditedDiscount(null);
                setTotalProfit(0);

                router.push({
                    pathname: '/invoices',
                    params: {
                        type: 'sales',
                    },
                });

            } else {
                setTextError('فشل حفظ الفاتورة');
                setShowErrorModal(true);
            }
        } catch (error) {
            console.error(error);
            setTextError('حدث خطأ أثناء حفظ الفاتورة');
            setShowErrorModal(true);
        } finally {
            setLooding(false);
        }
    }

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar
                barStyle={mode === 'dark' ? 'light-content' : 'dark-content'}
                backgroundColor={theme.background}
            />
            <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

                {/* Header */}
                <View style={styles.headerCard}>
                    <TouchableOpacity style={styles.headerSection} onPress={() => router.back()}>
                        <Ionicons name="arrow-back" size={26} color={theme.primary} />
                    </TouchableOpacity>
                    <View style={styles.divider} />
                    <View style={styles.headerTitleSection}>
                        <Text style={styles.headerText}>مبيعات</Text>
                    </View>
                    <View style={styles.divider} />

                    {
                        looding ?
                            <ActivityIndicator size={'small'} color={theme.primary} />
                            :
                            <TouchableOpacity style={styles.headerSection} onLongPress={handelSave}>
                                <Text style={styles.headerSaveText}>حفظ</Text>
                            </TouchableOpacity>
                    }
                </View>

                {/* بيانات العميل ورقم الهاتف */}
                <View style={styles.customerRow}>
                    <View style={styles.inputContainerHalf}>
                        <Text style={styles.floatingLabel}>رقم الهاتف</Text>
                        <TextInput
                            style={styles.textInput}
                            value={phone}
                            onChangeText={setPhone}
                            keyboardType="phone-pad"
                            placeholderTextColor={theme.textMuted}
                            placeholder="01xxxxxxxxx"
                            cursorColor={theme.primary}
                        />
                    </View>
                    <View style={styles.inputContainerHalf}>
                        <Text style={styles.floatingLabel}>اسم العميل</Text>
                        <TextInput
                            style={styles.textInput}
                            value={customerName}
                            onChangeText={setCustomerName}
                            placeholderTextColor={theme.textMuted}
                            placeholder="الاسم"
                            cursorColor={theme.primary}
                        />
                    </View>
                </View>

                {/* صف إدخال الكود والكمية وزر الإضافة */}
                <View style={styles.addProductRow}>
                    <TouchableOpacity
                        style={styles.addBtn}
                        activeOpacity={0.8}
                        onPress={handleAddProduct}
                    >
                        <Text style={styles.addBtnText}>اضافة</Text>
                    </TouchableOpacity>

                    <View style={styles.qtyContainer}>
                        <Text style={styles.floatingLabel}>الكمية</Text>
                        <TextInput
                            style={styles.textInput}
                            value={quantity}
                            onChangeText={(text) =>
                                setQuantity(text.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d).toString()))
                            }
                            keyboardType="numeric"
                            placeholderTextColor={theme.textMuted}
                            cursorColor={theme.primary}
                            placeholder="1"
                        />
                    </View>

                    <View style={styles.codeContainer}>
                        {isCameraActive ? (
                            <View style={styles.inlineCameraWrapper}>
                                <CameraView
                                    style={styles.camera}
                                    facing="back"
                                    onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
                                    barcodeScannerSettings={{
                                        barcodeTypes: ["qr", "code128", "ean13", "ean8", "upc_a", "upc_e"],
                                    }}
                                    zoom={0.3}
                                />
                                <TouchableOpacity
                                    style={styles.closeInlineCameraBtn}
                                    onPress={() => setIsCameraActive(false)}
                                >
                                    <Ionicons name="close" size={24} color="#fff" />
                                </TouchableOpacity>
                            </View>
                        ) : (
                            <>
                                <Text style={styles.floatingLabel}>الكود</Text>
                                <TouchableOpacity
                                    style={styles.codeIcons}
                                    onPress={handleToggleCamera}
                                    activeOpacity={0.7}
                                >
                                    <MaterialCommunityIcons name="barcode-scan" size={22} color={theme.primary} />
                                </TouchableOpacity>
                                <TextInput
                                    style={[styles.textInput, { marginLeft: 30 }]}
                                    value={productCode}
                                    onChangeText={setProductCode}
                                    keyboardType="numeric"
                                    placeholderTextColor={theme.textMuted}
                                    cursorColor={theme.primary}
                                    placeholder="ادخل الكود"
                                />
                            </>
                        )}
                    </View>
                </View>

                {/* ملخص الخصم والإجمالي */}
                <View style={styles.summaryRow}>
                    <View style={styles.summaryBox}>
                        <Text style={styles.summaryLabel}>الإجمالي</Text>
                        <View style={styles.horLine} />
                        <Text style={styles.summaryValue}>{formatMoney(totalPriceAD)}</Text>
                    </View>

                    {/* حقلان للخصم: قيمة + نسبة */}
                    <View style={styles.discountBox}>
                        <Text style={styles.floatingLabel}>خصم</Text>
                        <View style={styles.discountFieldsRow}>
                            <View style={styles.discountFieldWrapper}>
                                <Text style={styles.discountMiniLabel}>$ قيمة</Text>
                                <TextInput
                                    style={styles.discountInput}
                                    value={discountValue}
                                    onChangeText={handleChangeDiscountValue}
                                    keyboardType="numeric"
                                    placeholderTextColor={theme.textMuted}
                                    placeholder="0.0"
                                    cursorColor={theme.primary}
                                />
                            </View>

                            <View style={styles.discountFieldWrapper}>
                                <Text style={styles.discountMiniLabel}>% نسبة</Text>
                                <TextInput
                                    style={styles.discountInput}
                                    value={discountPercent}
                                    onChangeText={handleChangeDiscountPercent}
                                    keyboardType="numeric"
                                    placeholderTextColor={theme.textMuted}
                                    placeholder="0.0%"
                                    cursorColor={theme.primary}
                                />
                            </View>
                        </View>
                    </View>

                    <View style={styles.summaryBox}>
                        <Text style={styles.summaryLabel}>الكمية</Text>
                        <View style={styles.horLine} />
                        <Text style={styles.summaryValue}>{formatMoney(totalQty)}</Text>
                    </View>
                </View>

                {/* جدول المنتجات */}
                <View style={styles.tableContainer}>
                    <View style={styles.tableHeader}>
                        <Text style={[styles.tableHeaderCell, { flex: 0.8 }]}>الكود</Text>
                        <Text style={[styles.tableHeaderCell, { flex: 1.7 }]}>اسم المنتج</Text>
                        <Text style={[styles.tableHeaderCell, { flex: 0.8 }]}>الكمية</Text>
                        <Text style={[styles.tableHeaderCell, { flex: 0.8 }]}>سعر</Text>
                        <Text style={[styles.tableHeaderCell, { flex: 0.8 }]}>الكل</Text>
                        <View style={{ flex: 0.48, }} >
                            <TouchableOpacity onLongPress={() => { setItems([]) }} style={{ flex: 1, alignItems: 'flex-end' }}>
                                <Ionicons
                                    name="close"
                                    size={20}
                                    color={theme.danger}
                                />
                            </TouchableOpacity>
                        </View>
                    </View>
                    <FlatList
                        data={items}
                        keyExtractor={(item) => item.id}
                        scrollEnabled={false}
                        renderItem={({ item }) => (
                            <View style={styles.tableRow}>
                                <Text style={[styles.tableCell, { flex: 0.7 }]}>{item.code}</Text>
                                <Text style={[styles.tableCell, { flex: 1.9 }]} numberOfLines={1}>{item.name}</Text>
                                <Text style={[styles.tableCell, { flex: 0.9 }]}>{item.qty}</Text>
                                <Text style={[styles.tableCell, { flex: 0.9 }]}>{item.price}</Text>
                                <Text style={[styles.tableCell, { flex: 0.9, fontFamily: 'CairoBold' }]}>{(+item.price * +item.qty)}</Text>
                                <TouchableOpacity onPress={() => handleDeleteItem(item.id)} style={styles.deleteIconContainer}>
                                    <Feather name="trash-2" size={17} color="#e53935" />
                                </TouchableOpacity>
                            </View>
                        )}
                    />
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
        },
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
        },
        headerText: {
            fontSize: 14,
            fontWeight: '600',
            color: theme.text,
            fontFamily: 'CairoMedium',
        },
        headerSaveText: {
            color: theme.primary,
            fontSize: 14,
            fontFamily: 'CairoMedium',
        },
        divider: {
            width: 1,
            height: '80%',
            backgroundColor: theme.border,
        },
        customerRow: {
            flexDirection: 'row',
            paddingTop: 10,
            marginBottom: 20,
        },
        inputContainerHalf: {
            flex: 1,
            borderWidth: 1,
            borderColor: theme.primary,
            borderRadius: 8,
            marginHorizontal: 4,
            paddingHorizontal: 10,
            paddingVertical: 4,
            backgroundColor: theme.background,
            position: 'relative',
        },
        floatingLabel: {
            position: 'absolute',
            top: -15,
            right: 8,
            backgroundColor: theme.background,
            paddingHorizontal: 4,
            fontSize: 11,
            color: theme.primary,
            fontFamily: 'CairoMedium',
            zIndex: 6,
        },
        textInput: {
            fontSize: 12,
            color: theme.text,
            textAlign: 'center',
            fontFamily: 'CairoMedium',
            padding: 0,
            marginVertical: 4,
        },
        addProductRow: {
            flexDirection: 'row',
            paddingTop: 5,
            marginBottom: 20,
            gap: 8,
        },
        addBtn: {
            flex: 1,
            backgroundColor: theme.primary,
            borderRadius: 8,
            justifyContent: 'center',
            alignItems: 'center',
        },
        addBtnText: {
            color: '#FFFFFF',
            fontFamily: 'CairoBold',
            fontSize: 14,
        },
        qtyContainer: {
            flex: 1,
            borderWidth: 1,
            borderColor: theme.primary,
            borderRadius: 8,
            paddingVertical: 4,
            backgroundColor: theme.background,
            position: 'relative',
            justifyContent: 'center',
        },
        codeContainer: {
            flex: 1.8,
            borderWidth: 1,
            borderColor: theme.primary,
            borderRadius: 8,
            backgroundColor: theme.background,
            position: 'relative',
            height: 45,
            justifyContent: 'center',
        },
        codeIcons: {
            position: 'absolute',
            top: 10,
            left: 8,
            zIndex: 1,
        },
        inlineCameraWrapper: {
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            width: '100%',
            height: '100%',
            borderRadius: 8,
        },
        closeInlineCameraBtn: {
            position: 'absolute',
            top: 9,
            left: 6,
            zIndex: 10,
        },
        camera: {
            flex: 1,
            width: '100%',
            height: '100%',
            borderRadius: 7,
        },
        summaryRow: {
            flexDirection: 'row',
            marginBottom: 15,
            justifyContent: 'center',
            alignItems: 'stretch',
        },
        summaryBox: {
            flex: 1,
            borderWidth: 1,
            borderColor: theme.primary,
            borderRadius: 8,
            paddingVertical: 4,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: theme.surface,
        },
        discountBox: {
            flex: 1.7,
            borderWidth: 1,
            borderColor: theme.primary,
            borderRadius: 8,
            paddingTop: 10,
            paddingBottom: 6,
            paddingHorizontal: 6,
            justifyContent: 'center',
            marginHorizontal: 8,
            backgroundColor: theme.background,
            position: 'relative',
        },
        discountFieldsRow: {
            flexDirection: 'row-reverse',
            gap: 6,
            width: '100%',
        },
        discountFieldWrapper: {
            flex: 1,
            alignItems: 'center',
        },
        discountMiniLabel: {
            fontSize: 10,
            fontFamily: 'CairoBold',
            color: theme.primary,
            marginBottom: 3,
        },
        discountInput: {
            width: '100%',
            height: 36,
            borderWidth: 1,
            borderColor: theme.primary,
            borderRadius: 8,
            textAlign: 'center',
            fontSize: 12,
            color: theme.text,
            backgroundColor: theme.background,
            fontFamily: 'CairoMedium',
            padding: 0,
        },
        summaryLabel: {
            fontSize: 12,
            color: theme.primary,
            fontFamily: 'CairoMedium',
        },
        summaryValue: {
            fontSize: 12,
            fontFamily: 'CairoBold',
            color: theme.primary,
        },
        horLine: {
            backgroundColor: theme.border,
            height: 1,
            width: '80%',
            marginTop: 2,
        },
        tableContainer: {
            borderWidth: 1,
            borderColor: theme.border,
            borderRadius: 8,
            backgroundColor: theme.surface,
            overflow: 'hidden',
        },
        tableHeader: {
            flexDirection: 'row-reverse',
            backgroundColor: theme.background,
            borderBottomWidth: 1,
            borderBottomColor: theme.border,
            paddingVertical: 10,
            paddingHorizontal: 5,
        },
        tableHeaderCell: {
            textAlign: 'center',
            fontFamily: 'CairoBold',
            color: theme.primary,
            fontSize: 11,
        },
        tableRow: {
            flexDirection: 'row-reverse',
            borderBottomWidth: 1,
            borderBottomColor: theme.border,
            paddingVertical: 10,
            paddingHorizontal: '5%',
            alignItems: 'center',
        },
        tableCell: {
            textAlign: 'center',
            fontSize: 11,
            color: theme.text,
            fontFamily: 'CairoMedium',
        },
        deleteIconContainer: {
            width: 20,
            alignItems: 'center',
            justifyContent: 'center',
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
            width: '84%',
            backgroundColor: theme.surface,
            borderRadius: 16,
            padding: 20,
            alignItems: 'center',
            borderWidth: 1,
            borderColor: theme.border,
        },
        errorModalText: {
            fontSize: 15,
            fontFamily: 'CairoMedium',
            color: theme.text,
            textAlign: 'center',
            marginBottom: 16,
        },
        errorModalButton: {
            backgroundColor: theme.primary,
            borderRadius: 10,
            paddingVertical: 10,
            paddingHorizontal: 28,
        },
        errorModalButtonText: {
            fontSize: 15,
            fontFamily: 'CairoMedium',
            color: '#FFFFFF',
        },
    });