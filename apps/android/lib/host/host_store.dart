import 'dart:convert';
import 'package:sqflite/sqflite.dart';
import '../models.dart';

abstract interface class HostStore {
  Future<Json?> load();
  Future<void> save(Json value);
  Future<void> close();
}

class SqliteHostStore implements HostStore {
  SqliteHostStore._(this._db);
  final Database _db;
  Map<String, String> _cached = {};
  static Future<SqliteHostStore> open() async {
    final root = await getDatabasesPath();
    final db = await openDatabase('$root/atfuta-tv-host.sqlite', version: 2,
      onCreate: (db, _) => db.execute('CREATE TABLE host_sections (name TEXT PRIMARY KEY, data TEXT NOT NULL)'),
      onUpgrade: (db, oldVersion, _) async {
        if (oldVersion < 2) {
          await db.execute('CREATE TABLE host_sections (name TEXT PRIMARY KEY, data TEXT NOT NULL)');
          final rows = await db.query('room', where: 'id=1');
          if (rows.isNotEmpty) {
            final previous = jsonDecode(rows.single['data'] as String) as Json;
            for (final entry in previous.entries) {
              await db.insert('host_sections', {'name': entry.key, 'data': jsonEncode(entry.value)});
            }
          }
        }
      });
    return SqliteHostStore._(db);
  }
  @override
  Future<Json?> load() async {
    final rows = await _db.query('host_sections');
    _cached = {for (final row in rows) row['name'] as String: row['data'] as String};
    return rows.isEmpty ? null : {for (final entry in _cached.entries) entry.key: jsonDecode(entry.value)};
  }
  @override
  Future<void> save(Json value) async {
    final encoded = {for (final entry in value.entries) entry.key: jsonEncode(entry.value)};
    await _db.transaction((tx) async {
      for (final entry in encoded.entries) {
        if (_cached[entry.key] == entry.value) continue;
        await tx.insert('host_sections', {'name': entry.key, 'data': entry.value}, conflictAlgorithm: ConflictAlgorithm.replace);
      }
    });
    _cached = encoded;
  }
  @override
  Future<void> close() => _db.close();
}
