import { useState, useEffect, useCallback, useMemo } from 'react';
import { ActivityIndicator, FlatList, Image, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View, } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

import QuantityFilterModal from '../components/QuantityFilterModal';
import { getAllProducts } from '../database/querys';

const INITIAL_FILTERS = {
    suppliers: [],
    categories: [],
    subcategories: [],
    sortByPrice: '', // 'asc' | 'desc' | ''
    quantities: '', // 'asc' | 'desc' | ''
};

const formatPrice = (value) => {
    const num = Number(value ?? 0);
    return Number.isFinite(num) ? `${num.toFixed(2)} ج.م` : '0.00 ج.م';
};

export default function ProductsScreen() {
    const router = useRouter();
    const { theme, mode } = useTheme();
    const styles = getStyles(theme);

    const [searchQuery, setSearchQuery] = useState('');
    const [isFilterVisible, setIsFilterVisible] = useState(false);
    const [activeFilters, setActiveFilters] = useState(INITIAL_FILTERS);

    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);

    const getProducts = useCallback(async () => {
        setLoading(true);
        try {
            const rows = await getAllProducts();
            setProducts(Array.isArray(rows) ? rows : []);
        } catch (error) {
            console.error('Error loading products data:', error);
            setProducts([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            getProducts();
        }, [])
    );

    const hasActiveFilters = useMemo(() => {
        return (
            activeFilters.suppliers.length > 0 ||
            activeFilters.categories.length > 0 ||
            activeFilters.subcategories.length > 0 ||
            Boolean(activeFilters.sortByPrice)||
            Boolean(activeFilters.quantities)
        );
    }, [activeFilters]);

    const filteredProducts = useMemo(() => {
        const normalizedQuery = searchQuery.toLowerCase().trim().replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d).toString());

        const list = products.filter((item) => {
            const matchesSearch =
                !normalizedQuery ||
                (item?.name ?? '').toLowerCase().includes(normalizedQuery) ||
                String(item?.code ?? '').toLowerCase().includes(normalizedQuery) ||
                (item?.supplier ?? '').toLowerCase().includes(normalizedQuery);

            if (!matchesSearch) return false;

            if (
                activeFilters.suppliers.length > 0 &&
                !activeFilters.suppliers.includes(item?.supplier)
            ) {
                return false;
            }

            if (
                activeFilters.categories.length > 0 &&
                !activeFilters.categories.includes(item?.category)
            ) {
                return false;
            }

            if (
                activeFilters.subcategories.length > 0 &&
                !activeFilters.subcategories.includes(item?.sub_category)
            ) {
                return false;
            }

            const qtyFilter = String(activeFilters.quantities ?? '');
            const itemQty = Number(item?.quantity ?? 0);

            if (qtyFilter === '-1' && !(itemQty < 0)) {
                return false;
            }

            if (qtyFilter === '0' && !(itemQty === 0)) {
                return false;
            }

            if (qtyFilter === '1' && !(itemQty > 0)) {
                return false;
            }

            return true;
        });

        if (activeFilters.sortByPrice === 'asc') {
            return [...list].sort(
                (a, b) => Number(a?.selling_price ?? 0) - Number(b?.selling_price ?? 0)
            );
        }

        if (activeFilters.sortByPrice === 'desc') {
            return [...list].sort(
                (a, b) => Number(b?.selling_price ?? 0) - Number(a?.selling_price ?? 0)
            );
        }
        

        return list;
    }, [products, searchQuery, activeFilters]);

    const handleEditProduct = (product) => {
        router.push({
            pathname: '/newProduct',
            params: {
                product: JSON.stringify({
                    ...product,
                    image_uri: product.image_uri ? product.image_uri.split('/').pop() : null,
                }),
            },
        });
    };

    const renderProductItem = ({ item }) => (
        <TouchableOpacity
            style={styles.productCard}
            activeOpacity={0.9}
            onPress={() => handleEditProduct(item)}
        >
            <View style={styles.imageContainer}>
                <Image
                    source={{ uri: item?.image_uri || undefined }}
                    style={styles.productImage}
                    resizeMode="cover"
                />
                {item?.code != null ? (
                    <View style={styles.codeBadge}>
                        <Text style={styles.codeBadgeText}>#{item.code}</Text>
                    </View>
                ) : null}
            </View>

            <View style={styles.cardDetails}>
                <Text style={styles.supplierText} numberOfLines={1}>
                    {item?.supplier ?? ''}
                </Text>

                <Text style={styles.productNameText} numberOfLines={1}>
                    {item?.name ?? ''}
                </Text>

                <View style={styles.cardFooterRow}>
                    <Text style={styles.priceText} numberOfLines={1}>
                        {formatPrice(item?.selling_price)}
                    </Text>

                    <View style={{ flexDirection: 'row', gap: 7, alignItems: 'center' }}>
                        <Text style={styles.supplierText} numberOfLines={1}>
                            {item?.quantity ?? ''}
                        </Text>

                        <View style={styles.editIconBtn}>
                            <MaterialCommunityIcons
                                name="pencil-outline"
                                size={14}
                                color={theme.primary}
                            />
                        </View>
                    </View>
                </View>
            </View>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar
                barStyle={mode === 'dark' ? 'light-content' : 'dark-content'}
                backgroundColor={theme.background}
            />

            <View style={styles.contentContainer}>
                {/* Header Top Bar */}
                <View style={styles.headerCard}>
                    <TouchableOpacity
                        style={styles.headerIconBtn}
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

                    <View style={styles.headerTitleContainer}>
                        <Text style={styles.headerText}>المنتجات</Text>
                    </View>

                    <View style={styles.divider} />

                    <TouchableOpacity
                        style={[
                            styles.headerIconBtn,
                            hasActiveFilters && styles.activeFilterIconBtn,
                        ]}
                        onPress={() => setIsFilterVisible(true)}
                        activeOpacity={0.7}
                    >
                        <Ionicons
                            name={hasActiveFilters ? 'options' : 'options-outline'}
                            size={24}
                            color={theme.primary}
                        />
                    </TouchableOpacity>
                </View>

                {/* شريط البحث */}
                <View style={styles.searchContainer}>
                    <Ionicons
                        name="search-outline"
                        size={20}
                        color={theme.textMuted}
                        style={styles.searchIcon}
                    />
                    <TextInput
                        style={styles.searchInput}
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                        placeholder="ابحث بالاسم، الكود، أو المورد..."
                        placeholderTextColor={theme.textMuted}
                        textAlign="right"
                    />
                    {searchQuery.length > 0 && (
                        <TouchableOpacity
                            onPress={() => setSearchQuery('')}
                            style={styles.clearIcon}
                        >
                            <Ionicons
                                name="close-circle"
                                size={18}
                                color={theme.textMuted}
                            />
                        </TouchableOpacity>
                    )}
                </View>

                {/* عدد النتائج */}
                <View style={styles.resultsMinimalRow}>
                    <View style={styles.resultsLine} />
                    <Text style={styles.resultsMinimalText}>
                        {loading
                            ? 'جاري التحميل...'
                            : filteredProducts.length === 1
                                ? '1 منتج'
                                : filteredProducts.length === 2
                                    ? 'منتجان'
                                    : `${filteredProducts.length} منتجات`}
                    </Text>
                    <View style={styles.resultsLine} />
                </View>

                {/* حالة التحميل أو الشبكة */}
                {loading ? (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" color={theme.primary} />
                        <Text style={styles.loadingText}>جاري تحميل المنتجات...</Text>
                    </View>
                ) : (
                    <FlatList
                        data={filteredProducts}
                        renderItem={renderProductItem}
                        keyExtractor={(item, index) => String(item?.id ?? index)}
                        numColumns={2}
                        columnWrapperStyle={styles.columnWrapper}
                        contentContainerStyle={styles.listContent}
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                        refreshing={loading}
                        onRefresh={getProducts}
                        ListEmptyComponent={
                            <View style={styles.emptyContainer}>
                                <Ionicons
                                    name="search-sharp"
                                    size={40}
                                    color={theme.textMuted}
                                />
                                <Text style={styles.emptyText}>
                                    لا توجد منتجات
                                </Text>
                            </View>
                        }
                    />
                )}
            </View>

            <QuantityFilterModal
                visible={isFilterVisible}
                currentFilters={activeFilters}
                onClose={() => setIsFilterVisible(false)}
                onApply={(filterData) => {
                    setActiveFilters({
                        suppliers: filterData?.suppliers ?? [],
                        categories: filterData?.categories ?? [],
                        subcategories: filterData?.subcategories ?? [],
                        sortByPrice: filterData?.sortByPrice ?? '',
                        quantities: filterData?.quantities ?? '',
                    });
                }}
            />
        </SafeAreaView>
    );
}

const getStyles = (theme) =>
    StyleSheet.create({
        container: {
            flex: 1,
            backgroundColor: theme.background,
        },
        contentContainer: {
            flex: 1,
            paddingHorizontal: 16,
            paddingTop: 16,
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
            marginBottom: 25,
            width: '100%',
            maxWidth: 700,
        },
        headerIconBtn: {
            padding: 4,
            borderRadius: 8,
        },
        activeFilterIconBtn: {
            backgroundColor: theme.background,
        },
        headerTitleContainer: {
            alignItems: 'center',
        },
        headerText: {
            fontSize: 14,
            fontWeight: '600',
            color: theme.text,
            fontFamily: 'CairoMedium',
        },
        divider: {
            width: 1,
            height: '80%',
            backgroundColor: theme.border,
        },
        searchContainer: {
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: theme.surface,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: theme.border,
            paddingHorizontal: 12,
            marginBottom: 10,
            width: '100%',
            height: 48,
        },
        searchIcon: {
            marginLeft: 8,
        },
        searchInput: {
            flex: 1,
            height: '100%',
            color: theme.text,
            fontSize: 13,
            fontFamily: 'CairoMedium',
            textAlign: 'right',
        },
        clearIcon: {
            padding: 4,
        },
        resultsMinimalRow: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 10,
            width: '100%',
            maxWidth: 700,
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
            color: theme.textMuted,
            fontFamily: 'CairoMedium',
            backgroundColor: theme.background,
            paddingHorizontal: 8,
        },
        loadingContainer: {
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
        },
        loadingText: {
            fontSize: 13,
            color: theme.textMuted,
            fontFamily: 'CairoMedium',
        },
        listContent: {
            paddingBottom: 30,
        },
        columnWrapper: {
            justifyContent: 'space-between',
            marginBottom: 14,
        },
        productCard: {
            width: '48%',
            backgroundColor: theme.surface,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: theme.border,
            overflow: 'hidden',
        },
        imageContainer: {
            position: 'relative',
            width: '100%',
            height: 150,
            backgroundColor: theme.border,
        },
        productImage: {
            width: '100%',
            height: '100%',
        },
        codeBadge: {
            position: 'absolute',
            top: 8,
            right: 8,
            backgroundColor: 'rgba(0, 0, 0, 0.7)',
            paddingHorizontal: 8,
            paddingVertical: 3,
            borderRadius: 6,
        },
        codeBadgeText: {
            color: '#FFFFFF',
            fontSize: 11,
            fontFamily: 'CairoBold',
        },
        cardDetails: {
            padding: 10,
        },
        supplierText: {
            fontSize: 12,
            fontFamily: 'CairoMedium',
            color: theme.textMuted,
            textAlign: 'center',
        },
        productNameText: {
            fontSize: 12,
            fontFamily: 'CairoMedium',
            color: theme.text,
            marginBottom: 8,
            textAlign: 'center',
        },
        cardFooterRow: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTopWidth: 1,
            borderTopColor: theme.border,
            paddingTop: 8,
        },
        priceText: {
            fontSize: 12,
            fontFamily: 'CairoBold',
            color: theme.primary,
        },
        editIconBtn: {
            backgroundColor: theme.background,
            padding: 6,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: theme.border,
        },
        emptyContainer: {
            alignItems: 'center',
            justifyContent: 'center',
            marginTop: 50,
            width: '100%',
        },
        emptyText: {
            marginTop: 10,
            fontSize: 14,
            color: theme.textMuted,
            fontFamily: 'CairoMedium',
        },
    });