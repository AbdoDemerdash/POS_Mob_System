import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, StatusBar, KeyboardAvoidingView, Platform, ScrollView, } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

export default function LoginScreen() {
    const router = useRouter();
    const { theme, mode } = useTheme();
    const { login } = useAuth();
    const styles = getStyles(theme);

    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    const [textError, setTextError] = useState('');

    useEffect(() => {
        setTextError('')
    }, [username, password]);

    const handleLogin = async () => {
        if (!username.trim() || !password.trim()) {
            setTextError('يرجى إدخال اسم المستخدم وكلمة المرور');
            return;
        }

        setIsLoading(true);

        const res = await login(username.trim(), password);

        setIsLoading(false);

        if (res.success) {
            router.replace('/home');
        } else {
            setTextError(res.message);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar
                barStyle={mode === 'dark' ? 'light-content' : 'dark-content'}
                backgroundColor={theme.background}
            />

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.keyboardView}
                keyboardVerticalOffset={5}

            >
                <ScrollView
                    contentContainerStyle={styles.scrollContainer}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* الشعار وعنوان التطبيق */}
                    <View style={styles.brandContainer}>
                        <View style={styles.logoWrapper}>
                            <Ionicons name="storefront" size={42} color={theme.primary} />
                        </View>
                        <Text style={styles.appName}>Mahsooba POS</Text>
                        <Text style={styles.appSubtitle}>نظام إدارة نقاط البيع والمبيعات</Text>
                    </View>

                    {/* كارد تسجيل الدخول */}
                    <View style={styles.loginCard}>
                        <Text style={styles.cardTitle}>تسجيل الدخول</Text>

                        {/* حقل اسم المستخدم */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>اسم المستخدم</Text>
                            <View style={styles.inputWrapper}>
                                <Ionicons
                                    name="person-outline"
                                    size={20}
                                    color={theme.textMuted}
                                    style={styles.inputIcon}
                                />
                                <TextInput
                                    style={styles.input}
                                    placeholder="أدخل اسم المستخدم..."
                                    placeholderTextColor={theme.textMuted}
                                    value={username}
                                    onChangeText={setUsername}
                                    autoCapitalize="none"
                                />
                            </View>
                        </View>

                        {/* حقل كلمة المرور */}
                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>كلمة المرور</Text>
                            <View style={styles.inputWrapper}>
                                <Ionicons
                                    name="lock-closed-outline"
                                    size={20}
                                    color={theme.textMuted}
                                    style={styles.inputIcon}
                                />
                                <TextInput
                                    style={styles.input}
                                    placeholder="••••••••"
                                    placeholderTextColor={theme.textMuted}
                                    value={password}
                                    onChangeText={setPassword}
                                    secureTextEntry={!showPassword}
                                />
                                <TouchableOpacity
                                    onPress={() => setShowPassword(!showPassword)}
                                    style={styles.eyeBtn}
                                    activeOpacity={0.7}
                                >
                                    <Ionicons
                                        name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                                        size={20}
                                        color={theme.textMuted}
                                    />
                                </TouchableOpacity>
                            </View>
                        </View>

                        {textError ? (
                            <View style={styles.errorContainer}>
                                <Ionicons name="alert-circle-outline" size={18} color="#FF3B30" />
                                <Text style={styles.errorText}>{textError}</Text>
                            </View>
                        ) : 

                        <TouchableOpacity
                            style={[styles.loginBtn, isLoading && { opacity: 0.7 }]}
                            onPress={handleLogin}
                            disabled={isLoading}
                            activeOpacity={0.85}
                        >
                            <Text style={styles.loginBtnText}>
                                {isLoading ? 'جاري التحقق...' : 'دخول إلى النظام'}
                            </Text>
                            {!isLoading && (
                                <Ionicons name="log-in-outline" size={20} color="#FFFFFF" />
                            )}
                        </TouchableOpacity>      
                        }

                    </View>

                    {/* تذييل الصفحة */}
                    <View style={styles.footerContainer}>
                        <Text style={styles.footerText}>© 2026 Mahsooba POS</Text>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const getStyles = (theme) =>
    StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: theme.background,
        },
        keyboardView: {
            flex: 1,
            backgroundColor: 'transparent'
        },
        scrollContainer: {
            flexGrow: 1,
            justifyContent: 'center',
            alignItems: 'center',
            paddingHorizontal: 16,
            paddingVertical: 24,
        },
        brandContainer: {
            alignItems: 'center',
            marginBottom: 28,
        },
        logoWrapper: {
            width: 82,
            height: 82,
            borderRadius: 24,
            backgroundColor: theme.primary + '15',
            borderWidth: 1.5,
            borderColor: theme.primary + '40',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 12,
        },
        appName: {
            fontSize: 24,
            color: theme.text,
            fontFamily: 'CairoBold',
        },
        appSubtitle: {
            fontSize: 13,
            color: theme.textMuted,
            fontFamily: 'CairoMedium',
            marginTop: 2,
        },
        loginCard: {
            width: '100%',
            maxWidth: 420,
            backgroundColor: theme.surface,
            borderRadius: 22,
            padding: 22,
            borderWidth: 1,
            borderColor: theme.border,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.05,
            shadowRadius: 8,
            elevation: 3,
        },
        cardTitle: {
            fontSize: 18,
            color: theme.text,
            fontFamily: 'CairoBold',
            textAlign: 'center',
            marginBottom: 20,
        },
        inputGroup: {
            marginBottom: 16,
        },
        inputLabel: {
            fontSize: 12,
            color: theme.text,
            fontFamily: 'CairoBold',
            textAlign: 'right',
            marginBottom: 6,
            paddingRight: 4,
        },
        inputWrapper: {
            flexDirection: 'row-reverse',
            alignItems: 'center',
            backgroundColor: theme.background,
            borderWidth: 1,
            borderColor: theme.border,
            borderRadius: 14,
            paddingHorizontal: 12,
            height: 55,
        },
        inputIcon: {
            marginLeft: 8,
        },
        input: {
            flex: systemCheck => { }, // placeholder
            flex: 1,
            fontSize: 13,
            color: theme.text,
            fontFamily: 'CairoMedium',
            textAlign: 'right',
        },
        eyeBtn: {
            padding: 4,
            marginRight: 4,
        },
        loginBtn: {
            backgroundColor: theme.primary,
            borderRadius: 14,
            height: 50,
            flexDirection: 'row-reverse',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            marginTop: 10,
            shadowColor: theme.primary,
            shadowOffset: { width: 0, height: 3 },
            shadowOpacity: 0.25,
            shadowRadius: 5,
            elevation: 4,
        },
        loginBtnText: {
            color: '#FFFFFF',
            fontSize: 15,
            fontFamily: 'CairoBold',
        },
        footerContainer: {
            marginTop: 28,
            alignItems: 'center',
        },
        footerText: {
            fontSize: 11,
            color: theme.textMuted,
            fontFamily: 'CairoMedium',
        },
        errorContainer: {
            flexDirection: 'row-reverse',
            alignItems: 'center',
            justifyContent:'center',
            backgroundColor: '#FF3B3015',
            borderWidth: 1,
            borderColor: '#FF3B3040',
            borderRadius: 12,
            padding: 10,
            marginBottom: 16,
            gap: 8,
        },
        errorText: {
            color: '#FF3B30',
            fontSize: 11,
            fontFamily: 'CairoMedium',
        },
    });