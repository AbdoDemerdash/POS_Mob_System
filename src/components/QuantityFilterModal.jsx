import React, { useState, useEffect } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

import { getCategories_or_subCategories_or_suppliers } from '../database/querys';

export default function QuantityFilterModal({ visible, onClose, onApply, currentFilters }) {
    const { theme } = useTheme();
    const styles = getStyles(theme);

    const [suppliersList, setSuppliersList] = useState([]);
    const [categoriesList, setCategoriesList] = useState([]);
    const [subcategoriesList, setSubcategoriesList] = useState([]);

    const loadAllListData = async () => {
        try {
            const categories = await getCategories_or_subCategories_or_suppliers('categories');
            const subCategories = await getCategories_or_subCategories_or_suppliers('sub_categories');
            const suppliers = await getCategories_or_subCategories_or_suppliers('suppliers');

            setCategoriesList(categories);
            setSubcategoriesList(subCategories);
            setSuppliersList(suppliers);
        } catch (error) {
            console.error('Error loading dropdown data:', error);
        }
    };

    // حالات الفلتر الداخلية
    const [suppliers, setSuppliers] = useState([]);
    const [categories, setCategories] = useState([]);
    const [subcategories, setSubcategories] = useState([]);
    const [sortByPrice, setSortByPrice] = useState(''); // 'asc' | 'desc' | ''
    const [quantities, setQuantities] = useState(''); // 1 | 0 | -1 | ''

    // تحديث الحالات عند فتح المودل بناءً على الفلاتر الحالية
    useEffect(() => {
        if (currentFilters) {
            setSuppliers(
                Array.isArray(currentFilters.suppliers)
                    ? currentFilters.suppliers
                    : currentFilters.supplier
                        ? [currentFilters.supplier]
                        : []
            );
            setCategories(
                Array.isArray(currentFilters.categories)
                    ? currentFilters.categories
                    : currentFilters.category
                        ? [currentFilters.category]
                        : []
            );
            setSubcategories(
                Array.isArray(currentFilters.subcategories)
                    ? currentFilters.subcategories
                    : currentFilters.subcategory
                        ? [currentFilters.subcategory]
                        : []
            );
            setSortByPrice(currentFilters.sortByPrice || '');
            setQuantities(
                currentFilters.quantities === '' || currentFilters.quantities == null
                    ? ''
                    : Number(currentFilters.quantities)
            );
        }
        if (visible) {
            loadAllListData();
        }
    }, [visible]);

    const handleToggleQuantity = (targetValue) => {
        setQuantities((prev) => (prev === targetValue ? '' : targetValue));
    };

    // دالة عامة للتعامل مع الاختيار المتعدد
    const toggleSelection = (item, list, setList) => {
        if (list.includes(item)) {
            setList(list.filter((i) => i !== item));
        } else {
            setList([...list, item]);
        }
    };

    const handleReset = () => {
        setSuppliers([]);
        setCategories([]);
        setSubcategories([]);
        setSortByPrice('');
        setQuantities('');
        onApply?.({
            suppliers: [],
            categories: [],
            subcategories: [],
            sortByPrice: '',
            quantities: '',
        });
        onClose?.();
    };

    const handleApply = () => {
        if (onApply) {
            onApply({
                suppliers,
                categories,
                subcategories,
                sortByPrice,
                quantities,
            });
        }
        onClose();
    };

    // التحقق هل يوجد أي فلتر مفعل حالياً؟
    const hasActiveFilters =
        categories.length > 0 ||
        subcategories.length > 0 ||
        suppliers.length > 0 ||
        sortByPrice !== '' ||
        quantities !== '';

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
                        <Text style={styles.resultsMinimalText}>فلتر المنتجات</Text>
                        <View style={styles.resultsLine} />
                    </View>

                    {/* شريط الفلاتر النشطة مع علامة (X) للإلغاء الفردي */}
                    {hasActiveFilters && (
                        <View style={styles.activeTagsContainer}>
                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                contentContainerStyle={styles.activeTagsScroll}
                            >
                                {/* زر الترتيب حسب السعر */}
                                {sortByPrice === 'asc' && (
                                    <View style={styles.activeTag}>
                                        <Text style={styles.activeTagText}>السعر: من الأقل للأعلى</Text>
                                        <TouchableOpacity onPress={() => setSortByPrice('')}>
                                            <Ionicons
                                                name="close-circle"
                                                size={16}
                                                color={styles.activeTagIcon.color}
                                            />
                                        </TouchableOpacity>
                                    </View>
                                )}
                                {sortByPrice === 'desc' && (
                                    <View style={styles.activeTag}>
                                        <Text style={styles.activeTagText}>السعر: من الأعلى للأقل</Text>
                                        <TouchableOpacity onPress={() => setSortByPrice('')}>
                                            <Ionicons
                                                name="close-circle"
                                                size={16}
                                                color={styles.activeTagIcon.color}
                                            />
                                        </TouchableOpacity>
                                    </View>
                                )}

                                {/* الأقسام الرئيسية */}
                                {categories.map((cat, idx) => (
                                    <View key={`cat-${idx}`} style={styles.activeTag}>
                                        <Text style={styles.activeTagText}>{cat}</Text>
                                        <TouchableOpacity
                                            onPress={() => toggleSelection(cat, categories, setCategories)}
                                        >
                                            <Ionicons
                                                name="close-circle"
                                                size={16}
                                                color={styles.activeTagIcon.color}
                                            />
                                        </TouchableOpacity>
                                    </View>
                                ))}

                                {/* الأقسام الفرعية */}
                                {subcategories.map((sub, idx) => (
                                    <View key={`sub-${idx}`} style={styles.activeTag}>
                                        <Text style={styles.activeTagText}>{sub}</Text>
                                        <TouchableOpacity
                                            onPress={() =>
                                                toggleSelection(sub, subcategories, setSubcategories)
                                            }
                                        >
                                            <Ionicons
                                                name="close-circle"
                                                size={16}
                                                color={styles.activeTagIcon.color}
                                            />
                                        </TouchableOpacity>
                                    </View>
                                ))}

                                {/* الموردين */}
                                {suppliers.map((sup, idx) => (
                                    <View key={`sup-${idx}`} style={styles.activeTag}>
                                        <Text style={styles.activeTagText}>{sup}</Text>
                                        <TouchableOpacity
                                            onPress={() => toggleSelection(sup, suppliers, setSuppliers)}
                                        >
                                            <Ionicons
                                                name="close-circle"
                                                size={16}
                                                color={styles.activeTagIcon.color}
                                            />
                                        </TouchableOpacity>
                                    </View>
                                ))}

                                {/* الكميات */}
                                {quantities === 1 && (
                                    <View style={styles.activeTag}>
                                        <Text style={styles.activeTagText}>اكبر من 0</Text>
                                        <TouchableOpacity onPress={() => setQuantities('')}>
                                            <Ionicons
                                                name="close-circle"
                                                size={16}
                                                color={styles.activeTagIcon.color}
                                            />
                                        </TouchableOpacity>
                                    </View>
                                )}
                                {quantities === 0 && (
                                    <View style={styles.activeTag}>
                                        <Text style={styles.activeTagText}>تساوي 0</Text>
                                        <TouchableOpacity onPress={() => setQuantities('')}>
                                            <Ionicons
                                                name="close-circle"
                                                size={16}
                                                color={styles.activeTagIcon.color}
                                            />
                                        </TouchableOpacity>
                                    </View>
                                )}
                                {quantities === -1 && (
                                    <View style={styles.activeTag}>
                                        <Text style={styles.activeTagText}>اقل من 0</Text>
                                        <TouchableOpacity onPress={() => setQuantities('')}>
                                            <Ionicons
                                                name="close-circle"
                                                size={16}
                                                color={styles.activeTagIcon.color}
                                            />
                                        </TouchableOpacity>
                                    </View>
                                )}
                            </ScrollView>
                        </View>
                    )}

                    <ScrollView
                        contentContainerStyle={styles.scrollContainer}
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                    >
                        {/* فلتر الكميات */}
                        <View style={styles.cardContainer}>
                            <View style={styles.sectionHeader}>
                                <View style={styles.line} />
                                <Text style={styles.sectionTitle}>فلتر الكميات</Text>
                            </View>

                            <View style={styles.operationTabsRow}>
                                <TouchableOpacity
                                    style={[
                                        styles.opTabButton,
                                        quantities === -1 && styles.opTabButtonActive,
                                    ]}
                                    activeOpacity={0.8}
                                    onPress={() => handleToggleQuantity(-1)}
                                >
                                    <Text
                                        style={[
                                            styles.opTabText,
                                            quantities === -1
                                                ? styles.opTabTextActive
                                                : styles.opTabTextInactive,
                                        ]}
                                    >
                                        اقل من 0
                                    </Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={[
                                        styles.opTabButton,
                                        quantities === 0 && styles.opTabButtonActive,
                                    ]}
                                    activeOpacity={0.8}
                                    onPress={() => handleToggleQuantity(0)}
                                >
                                    <Text
                                        style={[
                                            styles.opTabText,
                                            quantities === 0
                                                ? styles.opTabTextActive
                                                : styles.opTabTextInactive,
                                        ]}
                                    >
                                        تساوي 0
                                    </Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={[
                                        styles.opTabButton,
                                        quantities === 1 && styles.opTabButtonActive,
                                    ]}
                                    activeOpacity={0.8}
                                    onPress={() => handleToggleQuantity(1)}
                                >
                                    <Text
                                        style={[
                                            styles.opTabText,
                                            quantities === 1
                                                ? styles.opTabTextActive
                                                : styles.opTabTextInactive,
                                        ]}
                                    >
                                        اكبر من 0
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        </View>

                        {/* الترتيب حسب السعر */}
                        <View style={styles.cardContainer}>
                            <View style={styles.sectionHeader}>
                                <View style={styles.line} />
                                <Text style={styles.sectionTitle}>الترتيب حسب السعر</Text>
                            </View>

                            <View style={styles.operationTabsRow}>
                                <TouchableOpacity
                                    style={[
                                        styles.opTabButton,
                                        sortByPrice === 'desc' && styles.opTabButtonActive,
                                    ]}
                                    activeOpacity={0.8}
                                    onPress={() => setSortByPrice(sortByPrice === 'desc' ? '' : 'desc')}
                                >
                                    <Text
                                        style={[
                                            styles.opTabText,
                                            sortByPrice === 'desc'
                                                ? styles.opTabTextActive
                                                : styles.opTabTextInactive,
                                        ]}
                                    >
                                        من الأعلى للأقل
                                    </Text>
                                    <Ionicons
                                        name="arrow-down"
                                        size={16}
                                        color={sortByPrice === 'desc' ? '#FFFFFF' : theme.textMuted}
                                    />
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={[
                                        styles.opTabButton,
                                        sortByPrice === 'asc' && styles.opTabButtonActive,
                                    ]}
                                    activeOpacity={0.8}
                                    onPress={() => setSortByPrice(sortByPrice === 'asc' ? '' : 'asc')}
                                >
                                    <Text
                                        style={[
                                            styles.opTabText,
                                            sortByPrice === 'asc'
                                                ? styles.opTabTextActive
                                                : styles.opTabTextInactive,
                                        ]}
                                    >
                                        من الأقل للأعلى
                                    </Text>
                                    <Ionicons
                                        name="arrow-up"
                                        size={16}
                                        color={sortByPrice === 'asc' ? '#FFFFFF' : theme.textMuted}
                                    />
                                </TouchableOpacity>
                            </View>
                        </View>

                        {/* المورد */}
                        <View style={styles.cardContainer}>
                            <View style={styles.sectionHeader}>
                                <View style={styles.line} />
                                <Text style={styles.sectionTitle}>المورد</Text>
                            </View>

                            <View style={styles.chipsRow}>
                                {suppliersList.map((item, index) => {
                                    const isSelected = suppliers.includes(item.name);
                                    return (
                                        <TouchableOpacity
                                            key={index}
                                            style={[
                                                styles.chipButton,
                                                isSelected && styles.chipButtonActive,
                                            ]}
                                            activeOpacity={0.8}
                                            onPress={() => toggleSelection(item.name, suppliers, setSuppliers)}
                                        >
                                            <Text
                                                style={[
                                                    styles.chipText,
                                                    isSelected ? styles.chipTextActive : styles.chipTextInactive,
                                                ]}
                                            >
                                                {item.name}
                                            </Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                        </View>

                        {/* القسم الرئيسي */}
                        <View style={styles.cardContainer}>
                            <View style={styles.sectionHeader}>
                                <View style={styles.line} />
                                <Text style={styles.sectionTitle}>القسم الرئيسي</Text>
                            </View>

                            <View style={styles.chipsRow}>
                                {categoriesList.map((item, index) => {
                                    const isSelected = categories.includes(item.name);
                                    return (
                                        <TouchableOpacity
                                            key={index}
                                            style={[
                                                styles.chipButton,
                                                isSelected && styles.chipButtonActive,
                                            ]}
                                            activeOpacity={0.8}
                                            onPress={() =>
                                                toggleSelection(item.name, categories, setCategories)
                                            }
                                        >
                                            <Text
                                                style={[
                                                    styles.chipText,
                                                    isSelected ? styles.chipTextActive : styles.chipTextInactive,
                                                ]}
                                            >
                                                {item.name}
                                            </Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                        </View>

                        {/* القسم الفرعي */}
                        <View style={styles.cardContainer}>
                            <View style={styles.sectionHeader}>
                                <View style={styles.line} />
                                <Text style={styles.sectionTitle}>القسم الفرعي</Text>
                            </View>

                            <View style={styles.chipsRow}>
                                {subcategoriesList.map((item, index) => {
                                    const isSelected = subcategories.includes(item.name);
                                    return (
                                        <TouchableOpacity
                                            key={index}
                                            style={[
                                                styles.chipButton,
                                                isSelected && styles.chipButtonActive,
                                            ]}
                                            activeOpacity={0.8}
                                            onPress={() =>
                                                toggleSelection(
                                                    item.name,
                                                    subcategories,
                                                    setSubcategories
                                                )
                                            }
                                        >
                                            <Text
                                                style={[
                                                    styles.chipText,
                                                    isSelected ? styles.chipTextActive : styles.chipTextInactive,
                                                ]}
                                            >
                                                {item.name}
                                            </Text>
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                        </View>

                        <View style={styles.actionButtonsRow}>
                            <TouchableOpacity
                                style={styles.cancelButton}
                                activeOpacity={0.8}
                                onPress={handleReset}
                            >
                                <Text style={styles.cancelButtonText}>إلغاء</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.applyButton}
                                activeOpacity={0.8}
                                onPress={handleApply}
                            >
                                <Text style={styles.applyButtonText}>تطبيق الفلتر والترتيب</Text>
                            </TouchableOpacity>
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
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            maxHeight: '85%',
            paddingTop: 14,
            borderWidth: 1,
            borderColor: theme.border,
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


        activeTagsContainer: {
            marginBottom: 12,
            paddingHorizontal: 16,
            width: '100%',
            transform: [{ scaleX: -1 }],
        },
        activeTagsScroll: {
            gap: 8,
            alignItems: 'center',
            transform: [{ scaleX: -1 }],
        },
        activeTag: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: theme.surface,
            borderWidth: 1,
            borderColor: theme.primary,
            borderRadius: 20,
            paddingVertical: 4,
            paddingHorizontal: 10,
            gap: 6,
        },
        activeTagText: {
            fontSize: 11,
            fontFamily: 'CairoMedium',
            color: theme.primary,
        },
        activeTagIcon: {
            color: theme.primary,
        },
        scrollContainer: {
            paddingHorizontal: 16,
            paddingBottom: 40,
            alignItems: 'center',
        },
        cardContainer: {
            width: '100%',
            backgroundColor: theme.surface,
            borderRadius: 16,
            paddingHorizontal: 16,
            paddingVertical: 12,
            borderWidth: 1,
            borderColor: theme.border,
            marginBottom: 12,
        },
        sectionHeader: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            marginBottom: 10
        },
        line: {
            flex: 1,
            height: 1,
            backgroundColor: theme.border
        },
        sectionTitle: {
            fontSize: 11,
            color: '#A7B0AA',
            fontFamily: 'CairoMedium',
            textAlign: 'right'
        },
        operationTabsRow: {
            flexDirection: 'row',
            gap: 8,
            borderRadius: 30,
            backgroundColor: theme.background,
            padding: 4
        },
        opTabButton: {
            flex: 1,
            height: 40,
            borderRadius: 30,
            flexDirection: 'row-reverse',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 5,
            backgroundColor: theme.border,
        },
        opTabButtonActive: {
            backgroundColor: theme.primary
        },
        opTabText: {
            fontSize: 12,
            fontFamily: 'CairoMedium',
            color: theme.textMuted
        },
        opTabTextActive: {
            color: '#FFFFFF',
            fontFamily: 'CairoMedium'
        },
        opTabTextInactive: {
            color: theme.textMuted
        },

        chipsRow: {
            flexDirection: 'row-reverse',
            flexWrap: 'wrap',
            gap: 8,
        },
        chipButton: {
            paddingHorizontal: 14,
            height: 38,
            borderRadius: 19,
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: theme.background,
            borderWidth: 1,
            borderColor: theme.border,
        },
        chipButtonActive: {
            backgroundColor: theme.primary,
            borderColor: theme.primary,
        },
        chipText: {
            fontSize: 12,
            fontFamily: 'CairoMedium',
        },
        chipTextActive: {
            color: '#FFFFFF',
            fontFamily: 'CairoMedium',
        },
        chipTextInactive: {
            color: theme.textMuted,
        },


        actionButtonsRow: {
            flexDirection: 'row',
            gap: 10,
            marginTop: 8,
            width: '100%',
        },
        applyButton: {
            flex: 1.6,
            height: 48,
            backgroundColor: theme.primary,
            borderRadius: 14,
            justifyContent: 'center',
            alignItems: 'center',
        },
        applyButtonText: {
            color: '#FFFFFF',
            fontSize: 15,
            fontFamily: 'CairoBold'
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
    });