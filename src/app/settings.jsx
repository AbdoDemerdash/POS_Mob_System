import { AntDesign, FontAwesome6, Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Animated, Modal, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

import { SafeAreaView } from "react-native-safe-area-context";

import { useRouter } from "expo-router";
import { useTheme } from "../context/ThemeContext";
import useThemeAnimation from '../hooks/useThemeAnimation';

import { useAuth } from '../context/AuthContext';

import { getUsers, updateUserByRole, getStoreInfo, updateStoreInfo, resetDatabase, getInventoryProfitSummary } from '../database/querys';
import PricingProfitModal from '@/components/PricingProfitModal';

export default function SystemSettingsScreen() {
    const { logout, user } = useAuth();

    const router = useRouter();
    const { theme, mode, colorName, changeMode, changeColor } = useTheme();
    const styles = getStyles(theme);
    const colorOptions = Object.entries(theme.palettes);

    const { fadeAnim, handleThemeChange } = useThemeAnimation();


    const [accountsModalVisible, setAccountsModalVisible] = useState(false);
    const [activeModal, setActiveModal] = useState(null); // 'invoice' | 'whatsapp' | 'shopName' | null


    const [adminAccount, setAdminAccount] = useState({ name: 'Admin', password: '' });
    const [userAccount, setUserAccount] = useState({ name: 'User', password: '' });
    const [editingRole, setEditingRole] = useState(null);
    const [tempName, setTempName] = useState('');
    const [tempPassword, setTempPassword] = useState('');


    const [storeSettings, setStoreSettings] = useState({
        shop_name: 'Store Name',
        invoice_note: 'سبحان الله',
        whatsapp_msg: 'مرحبا',
    });
    const [tempInputValue, setTempInputValue] = useState('');
    const [activeKey, setActiveKey] = useState('');


    const fetchAppData = async () => {
        try {
            // users
            const users = await getUsers();
            const admin = users.find(u => u.role === 'admin');
            const regularUser = users.find(u => u.role === 'user');
            if (admin) setAdminAccount({ name: admin.username, password: admin.password });
            if (regularUser) setUserAccount({ name: regularUser.username, password: regularUser.password });

            // store_info
            const infoRows = await getStoreInfo();
            if (infoRows && infoRows.length > 0) {
                const settingsObj = {};
                infoRows.forEach(row => {
                    settingsObj[row.key] = row.value;
                });
                setStoreSettings(prev => ({ ...prev, ...settingsObj }));
            }
        } catch (error) {
            console.log('Error loading app data:', error);
        }
    };

    useEffect(() => {
        fetchAppData();
    }, []);

    // updateUser
    const handleSaveAccount = async () => {
        if (!tempName.trim() || !tempPassword.trim()) {
            return;
        }

        const success = await updateUserByRole(editingRole, tempName, tempPassword);
        if (success) {

            setEditingRole(null);
            fetchAppData();
        }
    };

    // updateStoreInfo
    const handleSaveStoreInfo = async () => {
        if (!tempInputValue.trim() && activeKey == 'shop_name') {
            return;
        }

        const success = await updateStoreInfo(activeKey, tempInputValue);
        if (success) {
            setActiveModal(null);
            fetchAppData();
        }
    };

    // عناصر القائمة مع ربط القيم مباشرة من storeSettings
    const settingsOptions = [
        {
            id: '1',
            title: 'الحسابات و الباسورد',
            value: '2',
            iconName: 'people',
            iconType: Ionicons,
            onPress: () => { fetchAppData(); setAccountsModalVisible(true); },
        },
        {
            id: '2',
            title: 'ملاحظات الفاتورة',
            value: storeSettings.invoice_note || '',
            iconName: 'chatbox-ellipses',
            iconType: Ionicons,
            onPress: () => {
                setActiveKey('invoice_note');
                setTempInputValue(storeSettings.invoice_note || '');
                setActiveModal('invoice');
            },
        },
        {
            id: '3',
            title: 'رسالة الواتس',
            value: storeSettings.whatsapp_msg || '',
            iconName: 'mail',
            iconType: Ionicons,
            onPress: () => {
                setActiveKey('whatsapp_msg');
                setTempInputValue(storeSettings.whatsapp_msg || '');
                setActiveModal('whatsapp');
            },
        },
        {
            id: '4',
            title: 'تغيير اسم المحل',
            value: storeSettings.shop_name || '',
            iconName: 'shop',
            iconType: AntDesign,
            onPress: () => {
                setActiveKey('shop_name');
                setTempInputValue(storeSettings.shop_name || '');
                setActiveModal('shopName');
            },
        },
        {
            id: '6',
            title: 'تقرير قيمة المخزون',
            value: '',
            iconName: 'dollar-sign',
            iconType: FontAwesome6,
            onPress: () => {
                setPricingProfitModalVisible(true);
            },
        },
        {
            id: '8',
            title: 'إعادة ضبط المصنع',
            value: '',
            iconName: 'reload',
            iconType: Ionicons,
            onPress: () => {
                setResetError('');
                setResetPassword('');
                setResetModalVisible(true);
            },
        },
    ];

    const [resetModalVisible, setResetModalVisible] = useState(false);
    const [resetPassword, setResetPassword] = useState('');
    const [resetError, setResetError] = useState('');
    const [isResetting, setIsResetting] = useState(false);

    const handleConfirmReset = async () => {
        if (!resetPassword.trim()) {
            setResetError('من فضلك أدخل كلمة مرور المدير');
            return;
        }

        if (resetPassword !== adminAccount.password) {
            setResetError('كلمة المرور غير صحيحة');
            return;
        }

        try {
            setIsResetting(true);
            setResetError('');
            await resetDatabase();
            setResetModalVisible(false);
            setResetPassword('');
            setAccountsModalVisible(true);
        } catch (error) {
            console.log('Reset error:', error);
            setResetError('حدث خطأ أثناء إعادة ضبط المصنع');
        } finally {
            setIsResetting(false);
        }
    };

    const [PricingProfitModalVisible, setPricingProfitModalVisible] = useState(false);


    return (
        <Animated.View style={[{ flex: 1, backgroundColor: theme.background }, { opacity: fadeAnim }]}>
            <SafeAreaView style={styles.container}>
                <StatusBar barStyle={mode === "dark" ? "light-content" : "dark-content"} backgroundColor={theme.background} />

                <ScrollView contentContainerStyle={styles.scrollContainer}>

                    {/* Header Section */}
                    <View style={styles.headerCard}>
                        <View style={styles.headerSection}>
                            <TouchableOpacity onPress={() => router.back()}>
                                <Ionicons name="arrow-back" size={26} color={theme.primary} />
                            </TouchableOpacity>
                        </View>
                        <View style={styles.divider} />
                        <View style={styles.headerSection}>
                            <Text style={[styles.headerText, { fontFamily: 'CairoLight' }]}>إعدادات النظام</Text>
                        </View>
                        <View style={styles.divider} />
                        <TouchableOpacity style={styles.headerSection} onPress={logout}>
                            <Text style={[styles.headerText, styles.logoutText]}>خروج</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Theme Customization Card */}
                    <View style={styles.cardContainer}>
                        <View style={styles.sectionHeader}>
                            <View style={styles.line} />
                            <Text style={styles.sectionTitle}>تخصيص المظهر</Text>
                        </View>

                        <View style={styles.colorsRow}>
                            {colorOptions.map(([name, palette]) => (
                                <TouchableOpacity
                                    key={name}
                                    style={[
                                        styles.colorCircle,
                                        { backgroundColor: palette.primary },
                                        colorName === name && styles.selectedColorCircle,
                                    ]}
                                    onPress={() => changeColor(name)}
                                >
                                    {colorName === name && (
                                        <Ionicons name="checkmark" size={18} color="#FFFFFF" />
                                    )}
                                </TouchableOpacity>
                            ))}
                        </View>

                        <View style={styles.themeSelectorRow}>
                            <TouchableOpacity
                                style={styles.themeOption}
                                onPress={() => { if (mode !== 'light') { handleThemeChange(() => changeMode('light')) } }}
                            >
                                <View style={[styles.themeBox, styles.lightThemeBox]} />
                                <View style={styles.radioButtonRow}>
                                    <Ionicons
                                        name={mode === 'light' ? 'radio-button-on' : 'radio-button-off'}
                                        size={20}
                                        color={mode === 'light' ? theme.primary : theme.textMuted}
                                    />
                                    <Text style={styles.radioLabel}>فاتح</Text>
                                </View>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.themeOption}
                                onPress={() => { if (mode !== 'dark') { handleThemeChange(() => changeMode('dark')) } }}
                            >
                                <View style={[styles.themeBox, styles.darkThemeBox]} />
                                <View style={styles.radioButtonRow}>
                                    <Ionicons
                                        name={mode === 'dark' ? 'radio-button-on' : 'radio-button-off'}
                                        size={20}
                                        color={mode === 'dark' ? theme.primary : theme.textMuted}
                                    />
                                    <Text style={styles.radioLabel}>داكن</Text>
                                </View>
                            </TouchableOpacity>
                        </View>
                    </View>



                    {
                        user?.role == 'admin' && (
                            <>

                                {/* Options List Card */}
                                <View style={styles.cardContainer}>
                                    {settingsOptions.map((item, index) => {
                                        const IconComponent = item.iconType;
                                        const isLast = index === settingsOptions.length - 1;

                                        return (
                                            <TouchableOpacity
                                                key={item.id}
                                                style={[styles.listItem, !isLast && styles.listItemBorder]}
                                                activeOpacity={0.7}
                                                onPress={item.onPress}
                                            >
                                                <Ionicons name="chevron-back" size={18} color={theme.textSecondary} />

                                                <View style={styles.itemContent}>
                                                    <Text style={styles.itemTitle}>{item.title}</Text>
                                                    {item.value ? (
                                                        <Text style={styles.itemValue} numberOfLines={1}>
                                                            {item.value}
                                                        </Text>
                                                    ) : null}
                                                </View>

                                                <View style={styles.iconCircleContainer}>
                                                    <IconComponent name={item.iconName} size={18} color="#FFFFFF" />
                                                </View>
                                            </TouchableOpacity>
                                        );
                                    })}
                                </View>

                            </>
                        )
                    }

                </ScrollView>

                {/* Modal إدارة الحسابات والباسورد */}
                <Modal
                    visible={accountsModalVisible}
                    transparent={true}
                    animationType="fade"
                    onRequestClose={() => { setAccountsModalVisible(false); setEditingRole(null); }}
                >
                    <View style={styles.modalOverlay}>
                        <View style={styles.modalContent}>
                            <View style={styles.modalHeader}>
                                <View style={styles.modalTitleContainer}>
                                    <Ionicons name="shield-checkmark" size={20} color={theme.primary} />
                                    <Text style={styles.modalTitle}>إدارة الحسابات وكلمات المرور</Text>
                                </View>
                                <TouchableOpacity onPress={() => { setAccountsModalVisible(false); setEditingRole(null); }}>
                                    <Ionicons name="close" size={20} color={theme.text} />
                                </TouchableOpacity>
                            </View>

                            {editingRole ? (
                                <View style={styles.editContainer}>
                                    <Text style={styles.editBadgeText}>تعديل حساب: {editingRole === 'admin' ? 'المدير' : 'المستخدم'}</Text>
                                    <Text style={styles.inputLabel}>اسم المستخدم</Text>
                                    <TextInput style={styles.input} value={tempName} onChangeText={setTempName} placeholderTextColor={theme.textSecondary} />
                                    <Text style={styles.inputLabel}>كلمة المرور</Text>
                                    <TextInput style={styles.input} value={tempPassword} onChangeText={setTempPassword} placeholderTextColor={theme.textSecondary} />
                                    <View style={styles.editActions}>
                                        <TouchableOpacity style={[styles.actionBtn, styles.saveBtn]} onPress={handleSaveAccount}>
                                            <Text style={styles.actionBtnText}>حفظ</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity style={[styles.actionBtn, styles.cancelBtn]} onPress={() => setEditingRole(null)}>
                                            <Text style={[styles.cancelBtnText, { color: theme.text }]}>إلغاء</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            ) : (
                                <View style={styles.accountsListContainer}>
                                    <View style={styles.accountCard}>
                                        <View style={styles.accountInfo}>
                                            <Text style={styles.accountRole}>حساب المدير (Admin)</Text>
                                            <Text style={styles.accountDetail}>الاسم: <Text style={styles.highlightText}>{adminAccount.name}</Text></Text>
                                            <Text style={styles.accountDetail}>الباسورد: <Text style={styles.highlightText}>{adminAccount.password}</Text></Text>
                                        </View>
                                        <TouchableOpacity style={styles.editBtn} onPress={() => { setEditingRole('admin'); setTempName(adminAccount.name); setTempPassword(adminAccount.password); }}>
                                            <Text style={styles.editBtnText}>تعديل</Text>
                                        </TouchableOpacity>
                                    </View>

                                    <View style={styles.accountCard}>
                                        <View style={styles.accountInfo}>
                                            <Text style={styles.accountRole}>حساب المستخدم (User)</Text>
                                            <Text style={styles.accountDetail}>الاسم: <Text style={styles.highlightText}>{userAccount.name}</Text></Text>
                                            <Text style={styles.accountDetail}>الباسورد: <Text style={styles.highlightText}>{userAccount.password}</Text></Text>
                                        </View>
                                        <TouchableOpacity style={styles.editBtn} onPress={() => { setEditingRole('user'); setTempName(userAccount.name); setTempPassword(userAccount.password); }}>
                                            <Text style={styles.editBtnText}>تعديل</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            )}
                        </View>
                    </View>
                </Modal>

                {/* Modal تعديل إعدادات store_info */}
                <Modal
                    visible={activeModal !== null}
                    transparent={true}
                    animationType="fade"
                    onRequestClose={() => setActiveModal(null)}
                >
                    <View style={styles.modalOverlay}>
                        <View style={styles.modalContent}>
                            <View style={styles.modalHeader}>
                                <View style={styles.modalTitleContainer}>
                                    <Ionicons name="create-outline" size={20} color={theme.primary} />
                                    <Text style={styles.modalTitle}>
                                        {activeModal === 'invoice' && 'تعديل ملاحظات الفاتورة'}
                                        {activeModal === 'whatsapp' && 'تعديل رسالة الواتس'}
                                        {activeModal === 'shopName' && 'تغيير اسم المحل'}
                                    </Text>
                                </View>
                                <TouchableOpacity onPress={() => setActiveModal(null)}>
                                    <Ionicons name="close" size={20} color={theme.text} />
                                </TouchableOpacity>
                            </View>

                            <View style={styles.editContainer}>
                                <Text style={styles.inputLabel}>
                                    {activeModal === 'invoice' && 'النص الذي يظهر أسفل الفاتورة:'}
                                    {activeModal === 'whatsapp' && 'نص رسالة الواتساب الجاهزة:'}
                                    {activeModal === 'shopName' && 'اسم المحل :'}
                                </Text>

                                <TextInput
                                    style={[styles.input, { height: activeModal === 'shopName' ? 55 : 90, textAlignVertical: 'top' }]}
                                    value={tempInputValue}
                                    onChangeText={setTempInputValue}
                                    multiline={activeModal !== 'shopName'}
                                    placeholder="اكتب النص هنا..."
                                    placeholderTextColor={theme.textSecondary}
                                />

                                <View style={styles.editActions}>
                                    <TouchableOpacity
                                        style={[styles.actionBtn, styles.saveBtn]}
                                        onPress={handleSaveStoreInfo}
                                    >
                                        <Text style={styles.actionBtnText}>حفظ التغييرات</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.actionBtn, styles.cancelBtn]}
                                        onPress={() => setActiveModal(null)}
                                    >
                                        <Text style={[styles.cancelBtnText, { color: theme.text }]}>إلغاء</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>
                    </View>
                </Modal>

                {/* Modal تأكيد إعادة ضبط المصنع */}
                <Modal
                    visible={resetModalVisible}
                    transparent={true}
                    animationType="fade"
                    onRequestClose={() => {
                        if (!isResetting) {
                            setResetModalVisible(false);
                            setResetPassword('');
                            setResetError('');
                        }
                    }}
                >
                    <View style={styles.modalOverlay}>
                        <View style={styles.modalContent}>
                            <View style={styles.modalHeader}>
                                <View style={styles.modalTitleContainer}>
                                    <Ionicons name="warning" size={20} color={theme.warning} />
                                    <Text style={styles.modalTitle}>تأكيد إعادة ضبط المصنع</Text>
                                </View>
                                <TouchableOpacity
                                    disabled={isResetting}
                                    onPress={() => {
                                        setResetModalVisible(false);
                                        setResetPassword('');
                                        setResetError('');
                                    }}
                                >
                                    <Ionicons name="close" size={20} color={theme.text} />
                                </TouchableOpacity>
                            </View>

                            <View style={styles.editContainer}>
                                <Text style={styles.editBadgeText}>
                                    تحذير: سيتم مسح جميع المنتجات والمبيعات والسجلات نهائياً.
                                </Text>

                                <Text style={styles.inputLabel}>أدخل كلمة مرور المدير للتأكيد:</Text>
                                <TextInput
                                    style={styles.input}
                                    value={resetPassword}
                                    onChangeText={(text) => {
                                        setResetPassword(text);
                                        if (resetError) setResetError('');
                                    }}
                                    cursorColor={theme.primary}
                                    secureTextEntry
                                    placeholder="كلمة المرور"
                                    placeholderTextColor={theme.textSecondary}
                                />

                                {resetError ? (
                                    <Text style={{ color: theme.primary, fontSize: 13, fontFamily: 'CairoMedium', textAlign: 'center', marginBottom: 10 }}>
                                        {resetError}
                                    </Text>
                                ) : null}

                                <View style={styles.editActions}>
                                    <TouchableOpacity
                                        style={[styles.actionBtn, { backgroundColor: theme.danger, opacity: isResetting ? 0.7 : 1 }]}
                                        disabled={isResetting}
                                        onPress={handleConfirmReset}
                                    >
                                        <Text style={styles.actionBtnText}>
                                            {isResetting ? 'جاري المسح...' : 'تأكيد المسح'}
                                        </Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        style={[styles.actionBtn, styles.cancelBtn]}
                                        disabled={isResetting}
                                        onPress={() => {
                                            setResetModalVisible(false);
                                            setResetPassword('');
                                            setResetError('');
                                        }}
                                    >
                                        <Text style={[styles.cancelBtnText, { color: theme.text }]}>إلغاء</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>
                    </View>
                </Modal>

                <PricingProfitModal
                    visible={PricingProfitModalVisible}
                    onClose={() => setPricingProfitModalVisible(false)}
                />

            </SafeAreaView>
        </Animated.View>
    );
}

const getStyles = (theme) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.background
    },
    scrollContainer: {
        paddingHorizontal: 16,
        paddingVertical: 15,
        alignItems: 'center'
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
        maxWidth: 700,
    },
    headerText: {
        fontSize: 14,
        fontWeight: '600',
        color: theme.text,
        fontFamily: 'CairoMedium'
    },
    logoutText: {
        color: '#E55353',
        paddingBottom: 2
    },
    divider: {
        width: 1,
        height: '80%',
        backgroundColor: theme.border
    },
    cardContainer: {
        backgroundColor: theme.surface,
        borderRadius: 16,
        paddingHorizontal: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: theme.border,
        width: '100%',
        maxWidth: 700,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 12,
        marginBottom: 8
    },
    line: {
        flex: 1,
        height: 1,
        backgroundColor: theme.border
    },
    sectionTitle: {
        paddingLeft: 10,
        fontSize: 12,
        color: '#A7B0AA',
        fontFamily: 'CairoMedium',
        textAlign: 'right'
    },
    colorsRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        flexWrap: 'wrap',
        alignItems: 'center',
        marginBottom: 20,
        paddingVertical: 5
    },
    colorCircle: {
        width: 38,
        height: 38,
        borderRadius: 40,
        justifyContent: 'center',
        alignItems: 'center',
        margin: 5
    },
    selectedColorCircle: {
        borderColor: theme.text
    },
    themeSelectorRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center'
    },
    themeOption: {
        alignItems: 'center',
        width: '45%',
        marginBottom: 15
    },
    themeBox: {
        width: '100%',
        height: 40,
        borderRadius: 10,
        borderWidth: 1,
        marginBottom: 8
    },
    lightThemeBox: {
        backgroundColor: '#F8FAF8',
        borderColor: theme.border
    },
    darkThemeBox: {
        backgroundColor: '#525659',
        borderColor: theme.border
    },
    radioButtonRow: {
        flexDirection: 'row-reverse',
        alignItems: 'center'
    },
    radioLabel: {
        marginRight: 6,
        fontSize: 14,
        fontFamily: 'CairoBold',
        color: theme.text
    },
    listItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 12
    },
    listItemBorder: {
        borderBottomWidth: 1,
        borderBottomColor: theme.border
    },
    iconCircleContainer: {
        width: 35,
        height: 35,
        borderRadius: 50,
        backgroundColor: theme.primary,
        justifyContent: 'center',
        alignItems: 'center'
    },
    itemContent: {
        flex: 1,
        flexDirection: 'row-reverse',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginRight: 10
    },
    itemTitle: {
        fontSize: 14,
        fontFamily: 'CairoBold',
        color: theme.text,
        textAlign: 'right'
    },
    itemValue: {
        fontSize: 12,
        color: theme.textSecondary,
        marginLeft: 0,
        maxWidth: '35%',
        textAlign: 'left',
        marginBottom: 2,
        fontFamily: 'CairoMedium'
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
        marginBottom: 20,
        borderBottomWidth: 1,
        borderBottomColor: theme.border,
        paddingBottom: 12,
    },
    modalTitleContainer: {
        flexDirection: 'row-reverse',
        alignItems: 'center'
    },
    modalTitle: {
        fontSize: 15,
        fontFamily: 'CairoBold',
        color: theme.text,
        marginRight: 8
    },
    accountsListContainer: {
        gap: 12
    },
    accountCard: {
        flexDirection: 'row-reverse',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: theme.background,
        borderRadius: 14,
        padding: 14,
        borderWidth: 1,
        borderColor: theme.border,
    },
    accountInfo: {
        flex: 1,
        alignItems: 'flex-end'
    },
    accountRole: {
        fontSize: 14,
        fontFamily: 'CairoBold',
        color: theme.primary,
        marginBottom: 4
    },
    accountDetail: {
        fontSize: 12,
        fontFamily: 'CairoMedium',
        color: theme.textSecondary,
        textAlign: 'right',
        marginTop: 2
    },
    highlightText: {
        color: theme.text,
        fontFamily: 'CairoBold'
    },
    editBtn: {
        flexDirection: 'row-reverse',
        backgroundColor: theme.primary,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 10,
        alignItems: 'center',
    },
    editBtnText: {
        color: '#FFFFFF',
        fontSize: 12,
        fontFamily: 'CairoBold'
    },
    editContainer: {
        marginTop: 5
    },
    editBadgeText: {
        fontSize: 13,
        fontFamily: 'CairoBold',
        color: theme.primary,
        marginBottom: 12,
        textAlign: 'right'
    },
    inputLabel: {
        fontSize: 12,
        fontFamily: 'CairoMedium',
        color: theme.textSecondary,
        textAlign: 'right',
        marginBottom: 6
    },
    input: {
        backgroundColor: theme.background,
        borderWidth: 1,
        borderColor: theme.border,
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 10,
        color: theme.text,
        textAlign: 'right',
        marginBottom: 16,
        fontFamily: 'CairoMedium',
        fontSize: 14,
    },
    editActions: {
        flexDirection: 'row-reverse',
        justifyContent: 'space-between',
        marginTop: 8,
        gap: 10
    },
    actionBtn: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center'
    },
    saveBtn: {
        backgroundColor: theme.primary
    },
    cancelBtn: {
        backgroundColor: theme.background,
        borderWidth: 1,
        borderColor: theme.border
    },
    actionBtnText: {
        fontSize: 13,
        fontFamily: 'CairoBold',
        color: '#FFFFFF'
    },
    cancelBtnText: {
        fontSize: 13,
        fontFamily: 'CairoBold'
    },
});