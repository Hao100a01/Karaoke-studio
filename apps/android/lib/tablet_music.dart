import 'package:material_ui/material_ui.dart';
import 'models.dart';
import 'queue_actions.dart';

const _mint = Color(0xff8bffdc);
const _hero = BoxDecoration(
  borderRadius: BorderRadius.all(Radius.circular(24)),
  gradient: LinearGradient(colors: [Color(0xff43267f), Color(0xff212352)], end: Alignment.bottomRight),
);
const _heading = TextStyle(fontSize: 26, fontWeight: FontWeight.bold);

class TabletSearch extends StatelessWidget {
  const TabletSearch({super.key, required this.controller, required this.browse,
    required this.add, required this.changed});
  final TextEditingController controller;
  final VoidCallback browse, changed;
  final VoidCallback? add;

  static const genres = [
    ('Nhạc trẻ', Icons.headphones_rounded, 0xff5535a1),
    ('Bolero', Icons.favorite_rounded, 0xff91345c),
    ('Song ca', Icons.people_alt_rounded, 0xff116668),
    ('Remix', Icons.graphic_eq_rounded, 0xff294d9a),
    ('Trữ tình', Icons.piano_rounded, 0xff854527),
    ('Nhạc xưa', Icons.album_rounded, 0xff4e417e),
  ];

  @override
  Widget build(BuildContext context) {
    final direct = youtubeVideoId(controller.text) != null;
    final submit = direct ? add : controller.text.trim().isEmpty ? null : browse;
    final typing = MediaQuery.viewInsetsOf(context).bottom > 0;
    return ListView(padding: EdgeInsets.all(typing ? 8 : 24), children: [
      Container(decoration: _hero, padding: EdgeInsets.all(typing ? 8 : 24),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          if (!typing) ...[
            const Text('Tìm bài trên YouTube', style: _heading),
            const SizedBox(height: 18),
          ],
          Row(children: [
            Expanded(child: TextField(controller: controller, maxLength: 150,
              textInputAction: TextInputAction.search, style: const TextStyle(fontSize: 19),
              onChanged: (_) => changed(), onSubmitted: (_) => submit?.call(),
              decoration: InputDecoration(filled: true, fillColor: const Color(0xff15152a),
                counterText: '', hintText: 'Tên bài, ca sĩ hoặc liên kết', prefixIcon: const Icon(Icons.search),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(16)),
                suffixIcon: controller.text.isEmpty ? null : IconButton(tooltip: 'Xóa nội dung',
                  onPressed: () {controller.clear(); changed();}, icon: const Icon(Icons.close))))),
            const SizedBox(width: 12),
            FilledButton(onPressed: submit, style: FilledButton.styleFrom(minimumSize: const Size(112,60),
              backgroundColor: _mint,foregroundColor: const Color(0xff102526)),
              child: Text(direct ? 'Thêm bài' : 'Tìm kiếm',style: const TextStyle(fontSize: 18,fontWeight: FontWeight.bold))),
          ]),
          if (!typing) ...[
            const SizedBox(height: 14),
            Text(direct ? 'Thêm trực tiếp bằng mã video. Tên bài có thể chưa hiển thị.' :
              'Chạm vào kết quả để thêm bài vào hàng chờ.',style: const TextStyle(fontSize: 16)),
          ],
        ])),
      const SizedBox(height: 24),
      const Text('Chọn theo thể loại',style: TextStyle(fontSize: 21,fontWeight: FontWeight.bold)),
      const SizedBox(height: 14),
      LayoutBuilder(builder: (context, box) {
        final count = box.maxWidth >= 920 ? 3 : 2;
        return Wrap(spacing: 14,runSpacing: 14,children: [
          for (final (label,icon,color) in genres)
            SizedBox(width: (box.maxWidth-14*(count-1))/count,
              child: Material(color: Color(color),borderRadius: BorderRadius.circular(20),
                clipBehavior: Clip.antiAlias,child: InkWell(onTap: () {
                  controller.text = 'Karaoke $label';
                  changed();
                  browse();
                },child: Stack(alignment: Alignment.centerLeft, children: [
                  Positioned(right: -16, bottom: -42,child: Icon(Icons.album,size: 154,color: Colors.white12)),
                  Padding(padding: const EdgeInsets.symmetric(horizontal: 18,vertical: 28),
                    child: Row(children: [
                      Icon(icon,size: 36,color: Colors.white),const SizedBox(width: 14),
                      Expanded(child: Text(label,style: const TextStyle(fontSize: 21,fontWeight: FontWeight.bold,color: Colors.white))),
                      const Icon(Icons.chevron_right,color: Colors.white),
                    ])),
                ])))),
        ]);
      }),
    ]);
  }
}

class TabletQueue extends StatefulWidget {
  const TabletQueue({super.key,required this.queue,required this.device,required this.refresh,required this.onSearch});
  final List<QueueItem> queue;
  final String? device;
  final Future<void> Function() refresh;
  final VoidCallback onSearch;
  @override
  State<TabletQueue> createState() => _TabletQueueState();
}

class _TabletQueueState extends State<TabletQueue> {
  bool mine = false;
  @override
  Widget build(BuildContext context) {
    final all = widget.queue;
    final own = all.indexed.where((entry) => entry.$2.deviceId == widget.device).toList();
    final entries = mine ? own : all.indexed.toList();
    return RefreshIndicator(onRefresh: widget.refresh,child: ListView.builder(
      physics: const AlwaysScrollableScrollPhysics(),padding: const EdgeInsets.all(24),
      itemCount: entries.isEmpty ? 2 : entries.length+1,itemBuilder: (context,i) {
        if (i==0) return Column(crossAxisAlignment: CrossAxisAlignment.start,children: [
          Container(decoration: _hero,width: double.infinity,padding: const EdgeInsets.all(20),
            child: Wrap(alignment: WrapAlignment.spaceBetween,crossAxisAlignment: WrapCrossAlignment.center,runSpacing: 12,children: [
              Text('Hàng chờ · ${all.length} bài',style: _heading),
              FilledButton.icon(onPressed: widget.onSearch,icon: const Icon(Icons.add_rounded),
                label: const Text('Thêm bài',style: TextStyle(fontSize: 18))),
            ])),
          Padding(padding: const EdgeInsets.symmetric(vertical: 12),child: Wrap(spacing: 12,children: [
            for (final filter in [false,true])
              ChoiceChip(selected: mine==filter,onSelected: (_) => setState(() => mine=filter),
                padding: const EdgeInsets.all(12),label: Text(filter ? 'Bài của tôi (${own.length})' : 'Tất cả',
                  style: const TextStyle(fontSize: 17))),
          ])),
        ]);
        if (entries.isEmpty) return Center(child: Column(children: [
          const Icon(Icons.queue_music_rounded,color: _mint,size: 56),
          Text(mine ? 'Bạn chưa có bài trong hàng chờ' : 'Hàng chờ đang trống',style: const TextStyle(fontSize: 20)),
          TextButton(onPressed: widget.onSearch,child: const Text('Tìm bài hát')),
        ]));
        final (index,item) = entries[i-1];
        final next = index==0;
        final actions = QueueActions(key: ValueKey(item.id),item: item);
        final compact = MediaQuery.sizeOf(context).width < 740 || MediaQuery.textScalerOf(context).scale(16)>21;
        return Container(key: ValueKey(item.id),margin: const EdgeInsets.only(bottom: 12),
          padding: const EdgeInsets.all(18),decoration: BoxDecoration(
            color: next ? const Color(0xff163436) : const Color(0xff1b1b2b),
            borderRadius: BorderRadius.circular(20),border: next ? Border.all(color: const Color(0xff387873)) : null),
          child: Row(crossAxisAlignment: CrossAxisAlignment.center,children: [
            CircleAvatar(radius: 24,backgroundColor: next ? _mint : const Color(0xff493777),
              child: Text('${index+1}',style: TextStyle(color: next ? Colors.black : Colors.white,fontWeight: FontWeight.bold))),
            const SizedBox(width: 16),
            Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start,children: [
              if (next) const Text('HÁT TIẾP',style: TextStyle(color: _mint,letterSpacing: 1.4,fontWeight: FontWeight.bold)),
              Text(item.song.title,style: const TextStyle(fontSize: 19,fontWeight: FontWeight.w600)),
              const SizedBox(height: 6),
              Text(item.requestedBy,style: const TextStyle(fontSize: 16,color: Color(0xffcccadd))),
              if (compact) ...[const SizedBox(height: 10),actions],
            ])),
            if (!compact) ...[const SizedBox(width: 14),actions],
          ]));
      }));
  }
}
