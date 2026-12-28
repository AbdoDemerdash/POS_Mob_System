import React, { useState, useEffect } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View, TouchableWithoutFeedback, } from 'react-native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { generateAndShareBarcodePdf } from '../utils/barcodePdf';

import { getStoreInfo } from '../database/querys';




export default function InvoiceDetailsModal({ visible, onClose, invoice }) {
    const { theme } = useTheme();
    const styles = getStyles(theme);

    const [items, setItems] = useState([]);


    useEffect(() => {
        setItems(invoice);
    }, [invoice]);

    const handleDeleteItem = (itemId) => {
        const updatedItems = items.filter((item) => item.id !== itemId);
        setItems(updatedItems);
    };


    const [printing, setPrinting] = useState(false);

    const handlePreparePrint = async () => {
        if (printing) return;

        const validItems = items.filter((item) => String(item.code || '').trim() !== '');
        if (!validItems.length) {
            return;
        }

        const storeInfo = await getStoreInfo();
        const name = storeInfo.find((item) => item?.key === 'shop_name');

        try {
            setPrinting(true);

            await generateAndShareBarcodePdf(validItems, {
                widthMm: 30, 
                heightMm: 50,
                storeName: name.value,
            });
            onClose?.();

        } catch (error) {
            console.log('PDF print error:', error);
        } finally {
            setPrinting(false);
        }
    };

    if (!invoice) return null;

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent={true}
            onRequestClose={onClose}
        >
            <View style={styles.modalOverlay}>
                <View style={styles.modalContainer}>

                    {/* Header Top Bar */}
                    <View style={styles.resultsMinimalRow}>
                        <View style={styles.resultsLine} />
                        <Text style={styles.resultsMinimalText}>
                            طباعة الباركود
                        </Text>
                        <View style={styles.resultsLine} />
                    </View>

                    <ScrollView
                        contentContainerStyle={styles.scrollContainer}
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                    >


                        {/* جدول المنتجات داخل الفاتورة */}
                        <View style={styles.tableMainCard}>
                            <View style={styles.tableContent}>
                                <View style={styles.tableHeaderRow}>
                                    <Text style={[styles.tableHeaderCell, { flex: 0.7 }]}>حذف</Text>
                                    <Text style={[styles.tableHeaderCell, { flex: 0.8 }]}>كمية</Text>
                                    <Text style={[styles.tableHeaderCell, { flex: 1.8 }]}>اسم المنتج</Text>
                                    <Text style={[styles.tableHeaderCell, { flex: 0.8 }]}>الكود</Text>
                                </View>

                                {items.map((item) => (
                                    <View key={item.id} style={styles.tableBodyRow}>
                                        <TouchableOpacity
                                            style={[styles.tableBodyCell, { flex: 0.7 }]}
                                            onPress={() => handleDeleteItem(item.id)}
                                        >
                                            <MaterialIcons name="delete-outline" size={20} color={theme.danger || '#D32F2F'} />
                                        </TouchableOpacity>
                                        <Text style={[styles.tableBodyCell, { flex: 0.8 }]} numberOfLines={1}>{item.qty}</Text>
                                        <Text style={[styles.tableBodyCell, { flex: 1.8 }]} numberOfLines={1}>{item.name}</Text>
                                        <Text style={[styles.tableBodyCell, { flex: 0.8 }]} numberOfLines={1}>{item.code}</Text>
                                    </View>
                                ))}

                                {items.length === 0 && (
                                    <View style={styles.emptyState}>
                                        <Text style={styles.emptyText}>لا توجد منتجات </Text>
                                    </View>
                                )}
                            </View>
                        </View>



                        {/* زر تجهيز الكل للطباعة */}
                        <View style={styles.actionButtonsRow}>
                            <TouchableOpacity
                                style={styles.cancelButton}
                                activeOpacity={0.8}
                                onPress={onClose}
                            >
                                <Text style={styles.cancelButtonText}>إلغاء</Text>
                            </TouchableOpacity>

                            {items.length !== 0 && (
                                <TouchableOpacity
                                    style={styles.printButton}
                                    activeOpacity={0.8}
                                    onPress={handlePreparePrint}
                                >
                                    <Ionicons name="print" size={18} color="#FFFFFF" />

                                    <Text style={styles.printButtonText}>{printing ? 'جاري الطباعة...' : 'طباعة'}</Text>
                                    
                                </TouchableOpacity>
                            )}
                        </View>

                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}

const getStyles = (theme) =>
    StyleSheet.create({
        modalOverlay: {
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            justifyContent: 'flex-end',
        },
        modalContainer: {
            backgroundColor: theme.background,
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
            maxHeight: '90%',
            paddingTop: 15,
        },
        scrollContainer: {
            paddingHorizontal: 16,
            paddingBottom: 30,
            alignItems: 'center',
        },
        resultsMinimalRow: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 16,
            width: '100%',
            maxWidth: 700,
            gap: 12,
            paddingHorizontal: 20,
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

        tableMainCard: {
            width: '100%',
            backgroundColor: theme.surface,
            borderRadius: 16,
            padding: 10,
            borderWidth: 1,
            borderColor: theme.border,
            marginBottom: 12,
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
            paddingVertical: 6,
        },
        tableBodyRow: {
            flexDirection: 'row',
            backgroundColor: theme.background,
            borderRadius: 8,
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingVertical: 6,
        },
        tableHeaderCell: {
            justifyContent: 'center',
            alignItems: 'center',
            color: theme.primary,
            fontSize: 11,
            fontFamily: 'CairoBold',
            textAlign: 'center',
        },
        tableBodyCell: {
            justifyContent: 'center',
            alignItems: 'center',
            color: theme.text,
            fontSize: 11,
            fontFamily: 'CairoMedium',
            textAlign: 'center',
        },

        emptyState: {
            minHeight: 70,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: theme.background,
            borderRadius: 8,
        },
        emptyText: {
            color: theme.textMuted,
            fontSize: 13,
            fontFamily: 'CairoMedium',
        },


        actionButtonsRow: {
            flexDirection: 'row',
            gap: 10,
            marginTop: 8,
            width: '100%',
        },
        cancelButton: {
            flex: 1,
            height: 48,
            backgroundColor: theme.surface,
            borderWidth: 1.5,
            borderColor: theme.danger || '#D32F2F',
            borderRadius: 14,
            justifyContent: 'center',
            alignItems: 'center',
        },
        cancelButtonText: {
            color: theme.danger || '#D32F2F',
            fontSize: 15,
            fontFamily: 'CairoBold',
        },
        printButton: {
            flex: 1.5,
            height: 48,
            backgroundColor: theme.primary,
            borderRadius: 14,
            flexDirection: 'row',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 8,
        },
        printButtonText: {
            color: '#FFFFFF',
            fontSize: 15,
            fontFamily: 'CairoBold',
        },
    });