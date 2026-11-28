import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:atfuta_remote/main.dart';

void main() {
  testWidgets('empty pairing form keeps field-specific errors visible', (tester) async {
    await tester.pumpWidget(const ProviderScope(child: MaterialApp(home: ConnectionScreen())));
    await tester.ensureVisible(find.text('Vào phòng'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Vào phòng'));
    await tester.pump();
    expect(find.text('Nhập tên của bạn.'), findsOneWidget);
    expect(find.text('Nhập mã tham gia.'), findsOneWidget);
  });
}
