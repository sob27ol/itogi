import React from 'react';
import { Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Button, styles } from '../components/secondary';
export function BackTap({ copied, setCopied }: { copied: boolean; setCopied: (value: boolean) => void }) {
    return <View style={styles.card}>
        <Text style={styles.body}>1. Открой «Быстрые команды» и нажми «+».</Text>
        <Text style={styles.body}>2. Добавь действие «Открыть URL» и вставь адрес itogi://record.</Text>
        <Button title={copied ? 'Ссылка скопирована' : 'Скопировать ссылку'} secondary onPress={() => {
            void Clipboard.setStringAsync('itogi://record');
            setCopied(true);
        }}/>
        <Text style={styles.body}>3. Назови команду «Записать вечер».</Text>
        <Text style={styles.body}>
          {'4. Открой Настройки → Универсальный доступ → Касание → Касание задней панели → ' +
            'Двойное касание и выбери «Записать вечер».'}
        </Text>
        </View>;
}
