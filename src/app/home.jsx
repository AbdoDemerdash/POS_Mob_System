import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, StatusBar, } from 'react-native';

import { Ionicons, MaterialCommunityIcons, FontAwesome5, Feather, MaterialIcons, Octicons, } from '@expo/vector-icons';

import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';

import { useAuth } from '../context/AuthContext';



export default function HomeScreen() {
  const router = useRouter();

  const { logout, user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const { theme, mode } = useTheme();

  // نفس طريقة Settings
  const styles = getStyles(theme);

  return (
    <SafeAreaView style={styles.safeArea}>

      <StatusBar
        barStyle={mode === 'dark' ? 'light-content' : 'dark-content'}
        backgroundColor={theme.background}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >

        {/* Header */}
        <View style={styles.headerCard}>

          <View style={styles.headerSection}>
            <Text style={styles.headerText}>
              Admin
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={[styles.headerSection, { flex: 1.4 }]}>
            <Text
              style={[
                styles.headerText,
                {
                  fontFamily: 'CairoLight',
                  fontSize: 13,
                  color: theme.textSecondary,
                },
              ]}
            >
              23/8/2026
            </Text>
          </View>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.headerSection}
            onPress={logout}
          >
            <Text style={[styles.headerText, styles.logoutText]}>
              خروج
            </Text>
          </TouchableOpacity>

        </View>


        {/* العمليات اليومية */}
        <View style={styles.sectionContainer}>

          <View style={styles.sectionHeader}>
            <View style={styles.line} />

            <Text style={styles.sectionTitle}>
              العمليات اليوميه
            </Text>
          </View>


          {/* Grid Buttons */}
          <View style={styles.gridContainer}>

            <TouchableOpacity
              style={styles.gridButton}
              onPress={() => router.push('/sales')}
            >
              <Feather
                name="shopping-cart"
                size={25}
                color="#FFFFFF"
              />

              <Text style={styles.gridButtonText}>
                مبيعات
              </Text>
            </TouchableOpacity>


            <TouchableOpacity
              style={styles.gridButton}
              onPress={() => router.push('/daily-sales')}

            >
              <MaterialIcons
                name="attach-money"
                size={28}
                color="#FFFFFF"
              />

              <Text style={styles.gridButtonText}>
                اليوميه
              </Text>
            </TouchableOpacity>


            <TouchableOpacity
              style={styles.gridButton}
              onPress={() => router.push('/returns')}
            >
              <MaterialCommunityIcons
                name="cart-remove"
                size={28}
                color="#FFFFFF"
              />

              <Text style={styles.gridButtonText}>
                مرتجعات
              </Text>
            </TouchableOpacity>

          </View>


          {/* Buttons */}

          <TouchableOpacity
            style={styles.outlineButton}
            onPress={() => router.push('/invoices')}
          >
            <Text style={styles.outlineButtonText}>
              فواتير المبيعات و المرتجعات
            </Text>

            <MaterialCommunityIcons
              name="receipt-send-outline"
              size={24}
              color={theme.primary}
            />
          </TouchableOpacity>


          <TouchableOpacity
            style={styles.outlineButton}
            onPress={() => router.push('/store-expenses')}
          >
            <Text style={styles.outlineButtonText}>
              ورقة المصروفات اليومية
            </Text>

            <FontAwesome5
              name="money-bill-alt"
              size={20}
              color={theme.primary}
            />
          </TouchableOpacity>

        </View>


        {/* إدارة المنتجات والكميات */}
        <View style={styles.sectionContainer}>

          <View style={styles.sectionHeader}>

            <View style={styles.line} />

            <Text style={styles.sectionTitle}>
              اداره المنتجات والكميات
            </Text>

          </View>


          <TouchableOpacity
            style={[
              styles.outlineButton,
              !isAdmin && { opacity: 0.6}
            ]}
            disabled={!isAdmin}
            onPress={() => router.push('/newProduct')}
          >
            <Text style={styles.outlineButtonText}>
              إضافة بيانات منتج جديد
            </Text>

            <Feather
              name="plus-circle"
              size={24}
              color={theme.primary}
            />
          </TouchableOpacity>


          <TouchableOpacity
            style={[
              styles.outlineButton,
              !isAdmin && { opacity: 0.6}
            ]}
            disabled={!isAdmin}
            onPress={() => router.push('/edit-quantities')}

          >

            <Text style={styles.outlineButtonText}>
              تعديل كمية المنتجات
            </Text>

            <Octicons
              name="arrow-switch"
              size={22}
              color={theme.primary}
              style={{
                transform: [{ rotate: '90deg' }],
              }}
            />

          </TouchableOpacity>


          <TouchableOpacity
            style={[
              styles.outlineButton,
              !isAdmin && { opacity: 0.6}
            ]}
            disabled={!isAdmin}
            onPress={() => router.push('/stock-movements')}
          >

            <Text style={styles.outlineButtonText}>
              سجل حركة الكميات
            </Text>

            <MaterialCommunityIcons
              name="chart-box-outline"
              size={24}
              color={theme.primary}
            />

          </TouchableOpacity>


          <TouchableOpacity
            style={styles.outlineButton}
            onPress={() => router.push('/products')}

          >

            <Text style={styles.outlineButtonText}>
              عرض جميع المنتجات
            </Text>

            <MaterialCommunityIcons
              name="widgets-outline"
              size={24}
              color={theme.primary}
            />

          </TouchableOpacity>

        </View>


        {/* إعدادات النظام */}
        <View style={styles.sectionContainer}>

          <TouchableOpacity
            style={styles.outlineButton}
            onPress={() => router.push('/settings')}
          >

            <Text style={styles.outlineButtonText}>
              إعدادات النظام و الباسورد
            </Text>

            <Ionicons
              name="settings-outline"
              size={24}
              color={theme.primary}
            />

          </TouchableOpacity>

        </View>



      </ScrollView>

    </SafeAreaView>
  );
}


const getStyles = (theme) =>
  StyleSheet.create({

    safeArea: {
      flex: 1,
      backgroundColor: theme.background,
    },


    scrollContent: {
      paddingHorizontal: 16,
      paddingTop: 15,
      paddingBottom: 20,
      alignItems: 'center',
    },


    /* Header */

    headerCard: {
      flexDirection: 'row',
      backgroundColor: theme.surface,
      borderRadius: 14,
      paddingVertical: 8,
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 20,
      borderWidth: 1,
      borderColor: theme.border,
      width: '100%',
      maxWidth: 700,
    },


    headerSection: {
      flex: 1,
      alignItems: 'center',
    },


    headerText: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.text,
      fontFamily: 'CairoMedium',
    },


    logoutText: {
      color: '#E55353',
    },


    divider: {
      width: 1,
      height: '80%',
      backgroundColor: theme.border,
    },


    /* Sections */

    sectionContainer: {
      backgroundColor: theme.surface,
      borderRadius: 16,
      paddingVertical: 10,
      paddingHorizontal: 14,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: theme.border,
      width: '100%',
      maxWidth: 700,
    },


    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 12,
    },


    line: {
      flex: 1,
      height: 1,
      backgroundColor: theme.border,
    },


    sectionTitle: {
      fontSize: 12,
      color: theme.textSecondary,
      marginLeft: 8,
      textAlign: 'right',
      fontFamily: 'CairoMedium',
    },


    /* Grid */

    gridContainer: {
      flexDirection: 'row-reverse',
      justifyContent: 'space-between',
      marginBottom: 10,
    },


    gridButton: {
      backgroundColor: theme.primary,
      borderRadius: 14,
      paddingVertical: 12,
      alignItems: 'center',
      justifyContent: 'center',
      flex: 1,
      marginHorizontal: 3,
      height: 80,
    },


    gridButtonText: {
      color: '#FFFFFF',
      fontSize: 15,
      fontFamily: 'CairoMedium',
    },


    /* Outline Buttons */

    outlineButton: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.primary,
      borderRadius: 12,
      paddingVertical: 7,
      paddingHorizontal: 16,
      marginVertical: 5,
    },


    outlineButtonText: {
      fontSize: 14,
      color: theme.primary,
      textAlign: 'right',
      marginRight: 9,
      fontFamily: 'CairoBold',
    },

  });