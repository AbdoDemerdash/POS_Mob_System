import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getInventoryProfitSummary } from '../database/querys';
import { useTheme } from '../context/ThemeContext';

const INITIAL_DATA = {
    expected_profit: 0,
    total_cost_value: 0,
    total_products: 0,
    total_sell_value: 0,
    total_units: 0,
};

export default function PricingProfitModal({ visible, onClose }) {
    const { theme } = useTheme();
    const styles = getStyles(theme);

    const [data, setData] = useState(INITIAL_DATA);
    const [loading, setLoading] = useState(false);

    const fetchSummary = useCallback(async () => {
        try {
            setLoading(true);
            const result = await getInventoryProfitSummary();
            if (result) {
                setData({
                    expected_profit: result.expected_profit,
                    total_cost_value: result.total_cost_value,
                    total_products: result.total_products,
                    total_sell_value: result.total_sell_value,
                    total_units: result.total_units,
                });
            }
        } catch (error) {
            console.log('Error fetching profit summary:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (visible) {
            fetchSummary();
        }
    }, [visible, fetchSummary]);

    const formatMoney = (val = 0) =>
        Number(val || 0).toLocaleString('en-US', {
            minimumFractionDigits: 0,
            maximumFractionDigits: 2,
        });

    const formatCount = (val = 0) => Number(val || 0).toLocaleString('en-US');

    const rows = [
        {
            label: 'عدد الأصناف',
            value: formatCount(data.total_products),
            icon: 'cube-outline',
        },
        {
            label: 'إجمالي الكمية',
            value: formatCount(data.total_units),
            icon: 'layers-outline',
        },
        {
            label: 'إجمالي سعر الجملة',
            value: formatMoney(data.total_cost_value),
            icon: 'wallet-outline',
        },
        {
            label: 'إجمالي سعر البيع',
            value: formatMoney(data.total_sell_value),
            icon: 'pricetag-outline',
        },
        {
            label: 'الربح المتوقع',
            value: formatMoney(data.expected_profit),
            icon: 'trending-up',
        },
    ];

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <View style={styles.content}>
                    {/* Header */}
                    <View style={styles.header}>
                        <View style={styles.titleRow}>
                            <Ionicons name="stats-chart" size={20} color={theme.primary} />
                            <Text style={styles.title}>تقرير الأسعار والأرباح</Text>
                        </View>
                        <TouchableOpacity onPress={onClose} disabled={loading}>
                            <Ionicons name="close" size={22} color={theme.text} />
                        </TouchableOpacity>
                    </View>

                    {/* Body */}
                    {loading ? (
                        <View style={styles.loadingBox}>
                            <ActivityIndicator size="large" color={theme.primary} />
                            <Text style={styles.loadingText}>جاري تحميل البيانات...</Text>
                        </View>
                    ) : (
                        <>
                            <View style={styles.list}>
                                {rows.map((item, index) => (
                                    <View
                                        key={item.label}
                                        style={[
                                            styles.rowCard,
                                            index === rows.length - 1 && { marginBottom: 0 },
                                        ]}
                                    >
                                        <Text style={[styles.rowValue]} >
                                            {item.value}
                                        </Text>

                                        <View style={styles.rowLabelGroup}>
                                            <Text style={styles.rowLabel}>{item.label}</Text>
                                            <View style={styles.iconBadge}>
                                                <Ionicons name={item.icon} size={16} color="#FFFFFF" />
                                            </View>
                                        </View>
                                    </View>
                                ))}
                            </View>
                            {data.total_units < 0 && (
                                <Text style={styles.textE}>يرجي تسوية الكميات</Text>

                            )

                            }
                        </>
                    )}

                </View>
            </View>
        </Modal>
    );
}

const getStyles = (theme) =>
    StyleSheet.create({
        overlay: {
            flex: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.6)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 20,
        },
        content: {
            backgroundColor: theme.surface,
            borderRadius: 20,
            padding: 20,
            width: '100%',
            maxWidth: 460,
            borderWidth: 1,
            borderColor: theme.border,
        },
        header: {
            flexDirection: 'row-reverse',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingBottom: 12,
            marginBottom: 16,
            borderBottomWidth: 1,
            borderBottomColor: theme.border,
        },
        titleRow: {
            flexDirection: 'row-reverse',
            alignItems: 'center',
            gap: 8,
        },
        title: {
            fontSize: 15,
            fontFamily: 'CairoBold',
            color: theme.text,
        },
        loadingBox: {
            paddingVertical: 36,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
        },
        loadingText: {
            fontSize: 13,
            fontFamily: 'CairoMedium',
            color: theme.textSecondary,
        },
        list: {
            marginBottom: 16,
        },
        rowCard: {
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            backgroundColor: theme.background,
            borderRadius: 12,
            paddingVertical: 11,
            paddingHorizontal: 12,
            borderWidth: 1,
            borderColor: theme.border,
            marginBottom: 10,
        },
        profitCard: {
            borderColor: theme.primary,
        },
        rowLabelGroup: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
        },
        rowLabel: {
            fontSize: 13,
            fontFamily: 'CairoMedium',
            color: theme.text,
        },
        iconBadge: {
            width: 30,
            height: 30,
            borderRadius: 15,
            backgroundColor: theme.primary,
            justifyContent: 'center',
            alignItems: 'center',
        },
        rowValue: {
            fontSize: 14,
            fontFamily: 'CairoBold',
            color: theme.text,
            marginLeft: 5,

        },
        textE: {
            color: theme.danger,
            textAlign: 'center',
        }


    });