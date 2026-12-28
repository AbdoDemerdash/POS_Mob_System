import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { Image, Modal, ScrollView, StatusBar, StyleSheet, Text, TextInput,TouchableOpacity, View, } from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/context/ThemeContext';

import * as FileSystem from 'expo-file-system/legacy';

import {
    addCategories_or_subCategories_or_suppliers,
    getCategories_or_subCategories_or_suppliers,
    getLastProductCode,
    saveProductToDatabase,
} from '@/database/querys';


export default function ProductDetailsScreen() {
    const router = useRouter();
    const { product } = useLocalSearchParams();

    const { theme, mode } = useTheme();
    const styles = getStyles(theme);

    const [showModal, setShowModal] = useState(false);
    const [menuType, setMenuType] = useState(null);
    const [newItem, setNewItem] = useState('');
    const [showAddModal, setShowAddModal] = useState(false);

    const [dropdownData, setDropdownData] = useState({
        categories: [],
        sub_categories: [],
        suppliers: [],
    });

    const [productName, setProductName] = useState('');
    const [wholesalePrice, setWholesalePrice] = useState('');
    const [profitMargin, setProfitMargin] = useState('');
    const [sellingPrice, setSellingPrice] = useState('');
    const [supplier, setSupplier] = useState('');
    const [category, setCategory] = useState('');
    const [subCategory, setSubCategory] = useState('');
    const [imageUri, setImageUri] = useState(null);
    const [code, setCode] = useState(0);

    const [textError, setTextError] = useState('');
    const [showErrorModal, setShowErrorModal] = useState(false);

    const [isEditing, setIsEditing] = useState(false);

    useEffect(() => {
        loadAllDropdownData();
    }, []);

    useEffect(() => {
        if (!product) {
            setIsEditing(false);
            getLastCode();
            return;
        }

        try {
            const raw = Array.isArray(product) ? product[0] : product;
            const editingProduct = JSON.parse(raw);

            const rawImg = editingProduct.image_uri ?? null;
            const fileName = rawImg ? String(rawImg).split('/').pop().split('?')[0] : null;
            const resolvedImage = fileName && FileSystem.documentDirectory ? `${FileSystem.documentDirectory}products_images/${fileName}` : null;

            setIsEditing(true);
            setCode(editingProduct.code ?? '');
            setProductName(editingProduct.name ?? '');
            setSupplier(editingProduct.supplier ?? '');
            setCategory(editingProduct.category ?? '');
            setSubCategory(editingProduct.sub_category ?? '');
            setWholesalePrice(String(editingProduct.wholesale_price ?? ''));
            setProfitMargin(String(editingProduct.profit_margin ?? ''));
            setSellingPrice(String(editingProduct.selling_price ?? ''));
            setImageUri(resolvedImage);
        } catch (error) {
            console.error('Failed to parse product param:', error);
            setIsEditing(false);
            getLastCode();
        }
    }, [product]);

    const loadAllDropdownData = async () => {
        try {
            const categories = await getCategories_or_subCategories_or_suppliers('categories');
            const subCategories = await getCategories_or_subCategories_or_suppliers('sub_categories');
            const suppliers = await getCategories_or_subCategories_or_suppliers('suppliers');

            setDropdownData({
                categories: categories.map((item) => item.name),
                sub_categories: subCategories.map((item) => item.name),
                suppliers: suppliers.map((item) => item.name),
            });
        } catch (error) {
            console.error('Error loading dropdown data:', error);
        }
    };

    const getLastCode = async () => {
        const lc = await getLastProductCode();
        const nextCode = Number(lc || 0) + 1;
        setCode(nextCode);
    };

    const calculateSellingPrice = (wholesale, profit) => {
        const wPrice = parseFloat(wholesale);
        const pMargin = parseFloat(profit);

        if (!isNaN(wPrice) && !isNaN(pMargin)) {
            const calculated = wPrice + wPrice * (pMargin / 100);
            setSellingPrice(calculated.toFixed(2));
        } else if (!isNaN(wPrice) && (profit === '' || isNaN(pMargin))) {
            setSellingPrice(wholesale);
        } else {
            setSellingPrice('');
        }
    };

    const calculateProfitMargin = (wholesale, selling) => {
        const wPrice = parseFloat(wholesale);
        const sPrice = parseFloat(selling);

        if (!isNaN(wPrice) && !isNaN(sPrice) && wPrice > 0) {
            const profit = ((sPrice - wPrice) / wPrice) * 100;
            setProfitMargin(profit.toFixed(2));
        } else {
            setProfitMargin('');
        }
    };

    const addNewItem = async () => {
        const value = newItem.trim();
        if (!value || !menuType) return;

        const success = await addCategories_or_subCategories_or_suppliers(menuType, value);

        if (success) {
            setShowAddModal(false);
            await loadAllDropdownData();
            setShowModal(true);
        }

        setNewItem('');
    };

    // اختيار صورة المنتج
    const pickImage = async () => {
        const permissionResult =
            await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (!permissionResult.granted) {
            alert('نحتاج لفتح الصلاحية للوصول لصور المعرض!');
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            quality: 0.8,
        });

        if (!result.canceled) {
            setImageUri(result.assets[0].uri);
        }
    };

    const saveImagePermanently = async (uri) => {
        if (!uri) return null;

        if (uri.includes('products_images/')) {
            return uri;
        }

        try {
            const hiddenDir = `${FileSystem.documentDirectory}products_images/`;
            const dirInfo = await FileSystem.getInfoAsync(hiddenDir);

            if (!dirInfo.exists) {
                await FileSystem.makeDirectoryAsync(hiddenDir, { intermediates: true });
            }

            const cleanUri = uri.split('?')[0];
            const fileExtension = cleanUri.split('.').pop() || 'jpg';
            const fileName = `img_${Date.now()}.${fileExtension}`;
            const permanentUri = `${hiddenDir}${fileName}`;

            await FileSystem.copyAsync({
                from: uri,
                to: permanentUri,
            });

            return permanentUri;
        } catch (error) {
            console.error('Detailed Error saving image:', error.message, error);
            return null;
        }
    };

    const handleSaveProduct = async () => {
        if (!productName.trim()) {
            setTextError('برجاء إدخال اسم المنتج');
            setShowErrorModal(true);
            return;
        }

        if (!sellingPrice.trim() || !wholesalePrice.trim() || !profitMargin.trim()) {
            setTextError('برجاء إدخال الأسعار');
            setShowErrorModal(true);
            return;
        }

        if (parseFloat(profitMargin.trim()) < 0) {
            setTextError('نسبه الاسعار غير متوافقه');
            setShowErrorModal(true);
            return;
        }

        try {
            const profitValue = +sellingPrice - +wholesalePrice;
            const permanentImageUri = imageUri ? await saveImagePermanently(imageUri) : null;

            const success = await saveProductToDatabase(
                code,
                productName.trim().replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d).toString()),
                supplier || null,
                category || null,
                subCategory || null,
                Number(wholesalePrice).toFixed(2),
                Number(profitValue.toFixed(2)),
                Number(sellingPrice).toFixed(2),
                permanentImageUri
            );

            if (success) {
                if (isEditing) {
                    router.back();
                    return;
                }

                setTextError(`تم حفظ المنتج بنجاح برقم كود: ${code}`);
                setShowErrorModal(true);

                setProductName('');
                setImageUri(null);
                await getLastCode();
            } else {
                setTextError('حدث خطأ أثناء حفظ المنتج في قاعدة البيانات');
                setShowErrorModal(true);
            }
        } catch (error) {
            console.error('Error in handleSaveProduct:', error);
            setTextError('حدث خطأ غير متوقع');
            setShowErrorModal(true);
        }
    };

    // مسح البيانات
    function clearAll() {
        setProductName('');
        setWholesalePrice('');
        setProfitMargin('');
        setSellingPrice('');
        setSupplier('');
        setCategory('');
        setSubCategory('');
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
                            {isEditing ? 'تعديل منتج' : 'بيانات المنتج'}
                        </Text>
                    </View>

                    <View style={styles.divider} />

                    <TouchableOpacity
                        style={styles.headerSection}
                        onPress={clearAll}
                    >
                        <MaterialIcons
                            name="delete-outline"
                            size={26}
                            color={theme.danger}
                        />
                    </TouchableOpacity>
                </View>

                {/* اسم المنتج */}
                <View style={styles.inputContainer}>
                    <Text style={styles.fieldLabel}>اسم المنتج</Text>

                    <TextInput
                        style={styles.textInput}
                        placeholder="أدخل الاسم"
                        placeholderTextColor={theme.textMuted}
                        value={productName}
                        onChangeText={setProductName}
                        textAlign="center"
                        cursorColor={theme.primary}
                    />
                </View>

                {/* القسم والمورد والفرعي */}
                <View>
                    <View style={styles.rowContainer}>
                        <TouchableOpacity
                            style={styles.dropdownBox}
                            activeOpacity={0.7}
                            onPress={() => {
                                setMenuType('categories');
                                setShowModal(true);
                            }}
                        >
                            <Ionicons
                                name="chevron-down"
                                size={20}
                                color={theme.primary}
                            />

                            <Text
                                style={styles.dropdownText}
                                numberOfLines={1}
                                ellipsizeMode="tail"
                            >
                                {category || 'القسم'}
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.dropdownBox}
                            activeOpacity={0.7}
                            onPress={() => {
                                setMenuType('suppliers');
                                setShowModal(true);
                            }}
                        >
                            <Ionicons
                                name="chevron-down"
                                size={20}
                                color={theme.primary}
                            />

                            <Text
                                style={styles.dropdownText}
                                numberOfLines={1}
                                ellipsizeMode="tail"
                            >
                                {supplier || 'المورد'}
                            </Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.rowContainer}>
                        <TouchableOpacity
                            style={styles.dropdownBox}
                            activeOpacity={0.7}
                            onPress={() => {
                                setMenuType('sub_categories');
                                setShowModal(true);
                            }}
                        >
                            <Ionicons
                                name="chevron-down"
                                size={20}
                                color={theme.primary}
                            />

                            <Text
                                style={styles.dropdownText}
                                numberOfLines={1}
                                ellipsizeMode="tail"
                            >
                                {subCategory || 'القسم الفرعي'}
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* الأسعار */}
                <View style={styles.rowContainer}>
                    <View style={[styles.inputContainer, styles.flexInput]}>
                        <Text style={styles.fieldLabel}>سعر البيع</Text>

                        <TextInput
                            style={styles.numericInput}
                            value={sellingPrice}
                            onChangeText={(text) => {
                                setSellingPrice(text);
                                calculateProfitMargin(wholesalePrice, text);
                            }}
                            keyboardType="decimal-pad"
                            textAlign="center"
                            placeholder="0.00"
                            placeholderTextColor={theme.textMuted}
                            cursorColor={theme.primary}
                        />
                    </View>

                    <View style={[styles.inputContainer, styles.flexInput]}>
                        <Text style={styles.fieldLabel}>نسبة الربح</Text>

                        <TextInput
                            style={styles.numericInput}
                            value={profitMargin}
                            onChangeText={(text) => {
                                setProfitMargin(text);
                                calculateSellingPrice(wholesalePrice, text);
                            }}
                            keyboardType="decimal-pad"
                            textAlign="center"
                            placeholder="0.00%"
                            placeholderTextColor={theme.textMuted}
                            cursorColor={theme.primary}
                        />
                    </View>

                    <View style={[styles.inputContainer, styles.flexInput]}>
                        <Text style={styles.fieldLabel}>سعر الجملة</Text>

                        <TextInput
                            style={styles.numericInput}
                            value={wholesalePrice}
                            onChangeText={(text) => {
                                setWholesalePrice(text);
                                calculateSellingPrice(text, profitMargin);
                            }}
                            keyboardType="decimal-pad"
                            textAlign="center"
                            placeholder="0.00"
                            placeholderTextColor={theme.textMuted}
                            cursorColor={theme.primary}
                        />
                    </View>
                </View>

                {/* صورة المنتج */}
                <TouchableOpacity
                    style={styles.imagePickerCard}
                    onPress={pickImage}
                    activeOpacity={0.8}
                >
                    {imageUri ? (

                            <Image
                                source={{ uri: imageUri }}
                                style={styles.uploadedImage}
                                resizeMode="cover"
                            />
                    ) : (
                        <View style={styles.imagePlaceholder}>
                            <Ionicons
                                name="camera-outline"
                                size={40}
                                color={theme.primary}
                            />

                            <Text style={styles.imagePickerText}>
                                إضافة صورة
                            </Text>
                        </View>
                    )}
                </TouchableOpacity>

                {/* الحفظ وكود المنتج */}
                <View style={styles.bottomRow}>
                    <TouchableOpacity
                        style={styles.saveButton}
                        activeOpacity={0.8}
                        onPress={handleSaveProduct}
                    >
                        <Text style={styles.saveButtonText}>
                            {isEditing ? 'تعديل' : 'حفظ'}
                        </Text>
                    </TouchableOpacity>

                    <View style={styles.codeBox}>
                        <Text style={styles.codeText}>{code}</Text>
                    </View>
                </View>

                {/* قائمة اختيار القسم أو المورد أو القسم الفرعي */}
                <Modal
                    visible={showModal}
                    transparent
                    animationType="slide"
                    onRequestClose={() => setShowModal(false)}
                >
                    <View style={styles.modalOverlay}>
                        <TouchableOpacity
                            style={styles.modalBackdrop}
                            activeOpacity={1}
                            onPress={() => setShowModal(false)}
                        />

                        <View style={styles.menuContainer}>
                            <Text style={styles.menuTitle}>
                                {menuType === 'categories'
                                    ? 'اختر القسم'
                                    : menuType === 'suppliers'
                                        ? 'اختر المورد'
                                        : 'اختر القسم الفرعي'}
                            </Text>

                            <ScrollView
                                contentContainerStyle={{ flexGrow: 1 }}
                                style={{ maxHeight: 300 }}
                                keyboardShouldPersistTaps="handled"
                            >
                                {dropdownData[menuType]?.length > 0 ? (
                                    dropdownData[menuType].map((item) => (
                                        <TouchableOpacity
                                            key={item}
                                            style={styles.menuItem}
                                            onPress={() => {
                                                if (menuType === 'categories') {
                                                    setCategory(item);
                                                } else if (menuType === 'suppliers') {
                                                    setSupplier(item);
                                                } else {
                                                    setSubCategory(item);
                                                }
                                                setShowModal(false);
                                            }}
                                        >
                                            <Text style={styles.menuItemText}>
                                                {item}
                                            </Text>
                                        </TouchableOpacity>
                                    ))
                                ) : (
                                    <View style={styles.emptyContainer}>
                                        <Text style={styles.emptyText}>
                                            لا توجد عناصر مضافة بعد
                                        </Text>
                                    </View>
                                )}
                            </ScrollView>

                            <TouchableOpacity
                                style={styles.addNewButton}
                                activeOpacity={0.7}
                                onPress={() => {
                                    setShowModal(false);
                                    setShowAddModal(true);
                                }}
                            >
                                <Ionicons
                                    name="add-circle-outline"
                                    size={21}
                                    color={theme.primary}
                                />

                                <Text style={styles.addNewText}>
                                    {menuType === 'categories'
                                        ? 'إضافة قسم جديد'
                                        : menuType === 'suppliers'
                                            ? 'إضافة مورد جديد'
                                            : 'إضافة قسم فرعي جديد'}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </Modal>

                {/* نافذة إضافة عنصر جديد */}
                <Modal
                    visible={showAddModal}
                    transparent
                    animationType="slide"
                    onRequestClose={() => setShowAddModal(false)}
                >
                    <View style={styles.modalOverlay}>
                        <TouchableOpacity
                            style={styles.modalBackdrop}
                            activeOpacity={1}
                            onPress={() => setShowAddModal(false)}
                        />

                        <View style={styles.addModalContainer}>
                            <Text style={styles.addTitle}>
                                {menuType === 'categories'
                                    ? 'قسم جديد'
                                    : menuType === 'suppliers'
                                        ? 'مورد جديد'
                                        : 'قسم فرعي جديد'}
                            </Text>

                            <TextInput
                                style={styles.addInput}
                                placeholder={
                                    menuType === 'categories'
                                        ? 'اسم القسم'
                                        : menuType === 'suppliers'
                                            ? 'اسم المورد'
                                            : 'اسم القسم الفرعي'
                                }
                                placeholderTextColor={theme.textMuted}
                                value={newItem}
                                onChangeText={setNewItem}
                                textAlign="right"
                                cursorColor={theme.primary}
                                autoFocus
                            />

                            <View style={styles.buttonsRow}>
                                <TouchableOpacity
                                    style={styles.cancelButton}
                                    onPress={() => {
                                        setNewItem('');
                                        setShowAddModal(false);
                                    }}
                                >
                                    <Text style={styles.cancelText}>إلغاء</Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={styles.saveNewButton}
                                    onPress={addNewItem}
                                >
                                    <Text style={styles.saveNewText}>إضافة</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                </Modal>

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
            </ScrollView>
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
            paddingBottom: 25,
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
            marginBottom: 30,
            width: '100%',
            maxWidth: 700,
        },
        headerSection: {
            justifyContent: 'center',
            alignItems: 'center',
        },
        headerText: {
            fontSize: 15,
            color: theme.text,
            fontFamily: 'CairoMedium',
        },
        divider: {
            width: 1,
            height: 24,
            backgroundColor: theme.border,
        },
        inputContainer: {
            position: 'relative',
        },
        fieldLabel: {
            position: 'absolute',
            top: -17,
            right: 5,
            backgroundColor: theme.background,
            fontSize: 13,
            paddingHorizontal: 2,
            fontFamily: 'CairoMedium',
            color: theme.primary,
            zIndex: 1,
        },
        textInput: {
            height: 57,
            borderWidth: 1.5,
            borderColor: theme.primary,
            borderRadius: 12,
            paddingHorizontal: 16,
            fontSize: 15,
            fontFamily: 'CairoBold',
            color: theme.text,
            backgroundColor: theme.background,
            marginBottom: 20,
        },
        rowContainer: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            gap: 10,
            marginBottom: 23,
        },
        dropdownBox: {
            flex: 1,
            height: 57,
            borderWidth: 1.5,
            borderColor: theme.primary,
            borderRadius: 12,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 16,
            backgroundColor: theme.background,
        },
        dropdownText: {
            fontSize: 15,
            fontFamily: 'CairoMedium',
            color: theme.text,
            paddingBottom: 3,
            maxWidth: '90%',
            textAlign: 'right',
        },
        flexInput: {
            flex: 1,
            justifyContent: 'center',
            minWidth: 0,
        },
        numericInput: {
            height: 57,
            borderWidth: 1.5,
            borderColor: theme.primary,
            borderRadius: 12,
            fontSize: 15,
            fontFamily: 'CairoBold',
            color: theme.text,
            backgroundColor: theme.background,
            paddingHorizontal: 2,
        },
        imagePickerCard: {
            height: 250,
            width: '100%',
            backgroundColor: theme.input,
            borderRadius: 16,
            borderWidth: 1.5,
            borderColor: theme.border,
            justifyContent: 'center',
            alignItems: 'center',
            marginBottom: 24,
        },
        imagePlaceholder: {
            alignItems: 'center',
        },
        imagePickerText: {
            fontSize: 14,
            fontFamily: 'CairoMedium',
            color: theme.primary,
        },
        uploadedImage: {
            width: '100%',
            height: '100%',
            borderRadius: 16,
        },
        bottomRow: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
        },
        saveButton: {
            flex: 1,
            height: 50,
            backgroundColor: theme.primary,
            borderRadius: 12,
            justifyContent: 'center',
            alignItems: 'center',
        },
        saveButtonText: {
            color: '#FFFFFF',
            fontSize: 18,
            fontFamily: 'CairoMedium',
        },
        codeBox: {
            width: 100,
            height: 50,
            backgroundColor: theme.input,
            borderRadius: 12,
            borderWidth: 1.5,
            borderColor: theme.border,
            justifyContent: 'center',
            alignItems: 'center',
        },
        codeText: {
            fontSize: 16,
            color: theme.text,
            fontFamily: 'CairoBold',
        },
        modalOverlay: {
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: 'rgba(0,0,0,0.5)',

        },
        modalBackdrop: {
            backgroundColor: 'rgba(0,0,0,0.5)',
        },
        menuContainer: {
            width: '88%',
            backgroundColor: theme.surface,
            borderRadius: 16,
            padding: 16,
            borderWidth: 1,
            borderColor: theme.border,
        },
        menuTitle: {
            fontSize: 16,
            fontFamily: 'CairoBold',
            color: theme.text,
            textAlign: 'center',
            marginBottom: 12,
        },
        menuItem: {
            paddingVertical: 12,
            borderBottomWidth: 1,
            borderBottomColor: theme.border,
        },
        menuItemText: {
            fontSize: 15,
            fontFamily: 'CairoMedium',
            color: theme.text,
            textAlign: 'right',
        },
        emptyContainer: {
            paddingVertical: 24,
            alignItems: 'center',
        },
        emptyText: {
            fontSize: 14,
            fontFamily: 'CairoMedium',
            color: theme.textMuted,
        },
        addNewButton: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            paddingTop: 14,
        },
        addNewText: {
            fontSize: 15,
            fontFamily: 'CairoMedium',
            color: theme.primary,
        },
        addModalContainer: {
            width: '88%',
            backgroundColor: theme.surface,
            borderRadius: 16,
            padding: 18,
            borderWidth: 1,
            borderColor: theme.border,
        },
        addTitle: {
            fontSize: 16,
            fontFamily: 'CairoBold',
            color: theme.text,
            textAlign: 'center',
            marginBottom: 14,
        },
        addInput: {
            height: 50,
            borderWidth: 1.5,
            borderColor: theme.primary,
            borderRadius: 12,
            paddingHorizontal: 14,
            fontSize: 15,
            fontFamily: 'CairoMedium',
            color: theme.text,
            backgroundColor: theme.background,
            marginBottom: 16,
        },
        buttonsRow: {
            flexDirection: 'row',
            gap: 10,
        },
        cancelButton: {
            flex: 1,
            height: 44,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: theme.border,
            justifyContent: 'center',
            alignItems: 'center',
        },
        cancelText: {
            fontSize: 15,
            fontFamily: 'CairoMedium',
            color: theme.text,
        },
        saveNewButton: {
            flex: 1,
            height: 44,
            borderRadius: 10,
            backgroundColor: theme.primary,
            justifyContent: 'center',
            alignItems: 'center',
        },
        saveNewText: {
            fontSize: 15,
            fontFamily: 'CairoMedium',
            color: '#FFFFFF',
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