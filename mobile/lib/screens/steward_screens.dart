import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../core/format.dart';
import '../core/models.dart';
import '../core/validate.dart';
import '../ui/theme.dart';
import '../ui/widgets.dart';
import 'batches_screen.dart';

// Steward: farmers (list with search, detail, add, resend activation code),
// assigning a farmer to a batch, and their plans on Krishi (list and detail).

String _initial(Object? name) {
  final n = '${name ?? ''}'.trim();
  return n.isEmpty ? '?' : n[0].toUpperCase();
}

class FarmersScreen extends StatefulWidget {
  const FarmersScreen({super.key});
  @override
  State<FarmersScreen> createState() => _FarmersScreenState();
}

class _FarmersScreenState extends State<FarmersScreen> {
  final _loader = GlobalKey<LoaderState<List<Json>>>();
  final _search = TextEditingController();
  String _filter = 'all'; // all | active | pending

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  Future<void> _add() async {
    final code = await showFormSheet<String?>(context, builder: (_) => const _AddFarmerForm());
    if (!mounted || code == null) return;
    // code is '' when the server didn't return one (live site: sent by SMS).
    showSnack(context, code.isEmpty ? context.l.farmerAdded : '${context.l.farmerAdded} ${context.l.activationCode(code)}');
    _loader.currentState?.reload();
  }

  @override
  Widget build(BuildContext context) {
    final l = context.l;
    return Scaffold(
      appBar: AppBar(title: Text(l.farmersTitle)),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _add,
        icon: const Icon(Icons.person_add_alt_1),
        label: Text(l.addFarmer),
      ),
      body: Loader<List<Json>>(
        key: _loader,
        load: () async {
          final data = await context.api.get('/api/mobile/v1/steward/farmers');
          return (data['farmers'] as List).map((e) => Json.from(e as Map)).toList();
        },
        builder: (context, farmers, _) {
          if (farmers.isEmpty) {
            return ListView(children: [EmptyView(icon: Icons.groups_outlined, title: l.noFarmers, body: l.noFarmersHint)]);
          }
          final active = farmers.where((f) => f['status'] == 'active').length;
          final shown = farmers.where((f) {
            if (_filter == 'active' && f['status'] != 'active') return false;
            if (_filter == 'pending' && f['status'] == 'active') return false;
            return matchesQuery(_search.text, [f['fullName'], f['phone']]);
          }).toList();
          return ListView(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 96),
            children: [
              ResponsiveBody(
                child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                  SearchField(controller: _search, hint: l.searchFarmers, onChanged: (_) => setState(() {})),
                  const SizedBox(height: 10),
                  FilterChips<String>(
                    options: [
                      ('all', l.filterAll, farmers.length),
                      ('active', l.farmerActive, active),
                      ('pending', l.pendingActivation, farmers.length - active),
                    ],
                    selected: _filter,
                    onSelected: (v) => setState(() => _filter = v),
                  ),
                  const SizedBox(height: 10),
                  if (shown.isEmpty)
                    EmptyView(icon: Icons.search_off, title: l.noMatches, body: l.noMatchesHint)
                  else
                    for (final f in shown)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 8),
                        child: _FarmerTile(farmer: f, onBack: () => _loader.currentState?.reload()),
                      ),
                ]),
              ),
            ],
          );
        },
      ),
    );
  }
}

class _FarmerTile extends StatelessWidget {
  const _FarmerTile({required this.farmer, required this.onBack});
  final Json farmer;
  final VoidCallback onBack;

  @override
  Widget build(BuildContext context) {
    final l = context.l;
    final f = farmer;
    final isActive = f['status'] == 'active';
    return Card(
      clipBehavior: Clip.antiAlias,
      child: ListTile(
        onTap: () async {
          await context.push('/farmers/${f['id']}');
          onBack();
        },
        leading: CircleAvatar(
          backgroundColor: isActive ? KColors.brandTint : KColors.warningTint,
          child: Text(_initial(f['fullName']),
              style: TextStyle(fontWeight: FontWeight.w800, color: isActive ? KColors.greenDeep : KColors.warning)),
        ),
        title: Text('${f['fullName'] ?? '—'}', style: const TextStyle(fontWeight: FontWeight.w700)),
        subtitle: Text([
          '${f['phone'] ?? ''}',
          isActive ? l.activeBatchesCount((f['activeBatches'] as num?)?.toInt() ?? 0) : l.pendingActivation,
        ].join('\n')),
        isThreeLine: true,
        trailing: Row(mainAxisSize: MainAxisSize.min, children: [
          if (isActive && f['phone'] != null)
            IconButton(
              tooltip: l.call,
              icon: const Icon(Icons.call_outlined, color: KColors.brand),
              onPressed: () => callPhone('${f['phone']}'),
            ),
          const Icon(Icons.chevron_right, color: KColors.inkMuted),
        ]),
      ),
    );
  }
}

/// Steward: one farmer: contact, NID and address, activation, their batches.
class FarmerDetailScreen extends StatelessWidget {
  const FarmerDetailScreen({super.key, required this.id});
  final String id;

  Future<void> _resend(BuildContext context) async {
    try {
      final data = await context.api.post('/api/steward/farmers/$id/resend-activation');
      if (!context.mounted) return;
      final code = data['devOtp'] as String?;
      showSnack(context, code == null ? context.l.codeSent : '${context.l.codeSent} ${context.l.activationCode(code)}');
    } catch (e) {
      if (context.mounted) showSnack(context, errorText(context, e), error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l = context.l;
    final lang = context.lang;
    return Scaffold(
      appBar: AppBar(title: Text(l.farmer)),
      body: Loader<Json>(
        load: () => context.api.get('/api/mobile/v1/steward/farmers/$id'),
        builder: (context, data, _) {
          final f = Json.from(data['farmer'] as Map);
          final batches = (data['batches'] as List).map((e) => InvestmentSummary(Json.from(e as Map))).toList()
            ..sort((a, b) => (a.settled ? 1 : 0) - (b.settled ? 1 : 0));
          final isActive = f['status'] == 'active';
          return ListView(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
            children: [
              ResponsiveBody(
                child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                        Row(children: [
                          CircleAvatar(
                            radius: 26,
                            backgroundColor: KColors.brandTint,
                            child: Text(_initial(f['fullName']),
                                style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800, color: KColors.greenDeep)),
                          ),
                          const SizedBox(width: 14),
                          Expanded(
                            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                              Text('${f['fullName'] ?? '—'}', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
                              Text('${f['phone'] ?? ''}', style: const TextStyle(color: KColors.inkSecondary)),
                            ]),
                          ),
                          StatusChip(isActive ? l.farmerActive : l.pendingActivation,
                              tone: isActive ? Tone.success : Tone.warning),
                        ]),
                        const SizedBox(height: 12),
                        Row(children: [
                          if (f['phone'] != null)
                            Expanded(
                              child: OutlinedButton.icon(
                                onPressed: () => callPhone('${f['phone']}'),
                                icon: const Icon(Icons.call_outlined, size: 18),
                                label: Text(l.call),
                              ),
                            ),
                          if (!isActive) ...[
                            const SizedBox(width: 10),
                            Expanded(
                              child: FilledButton.icon(
                                onPressed: () => _resend(context),
                                icon: const Icon(Icons.sms_outlined, size: 18),
                                label: Text(l.resendCode),
                              ),
                            ),
                          ],
                        ]),
                      ]),
                    ),
                  ),
                  const SizedBox(height: 12),
                  SectionCard(
                    title: l.contactSection,
                    child: Column(children: [
                      KeyValue(l.phoneLabel, '${f['phone'] ?? '—'}'),
                      if (f['email'] != null) KeyValue(l.email, '${f['email']}'),
                      KeyValue(l.nidNumber, '${f['nidNumber'] ?? '—'}'),
                      KeyValue(l.farmerAddress, '${f['address'] ?? '—'}'),
                      KeyValue(l.addedLabel, dateText(lang, f['createdAt'])),
                      KeyValue(l.activatedLabel, f['activatedAt'] == null ? '—' : dateText(lang, f['activatedAt'])),
                    ]),
                  ),
                  const SizedBox(height: 8),
                  _Heading('${l.batchesTitle} (${batches.length})'),
                  if (batches.isEmpty)
                    Card(child: Padding(padding: const EdgeInsets.all(16), child: Text(l.noFarmerBatches)))
                  else
                    for (final b in batches) BatchCard(item: b),
                ]),
              ),
            ],
          );
        },
      ),
    );
  }
}

class _Heading extends StatelessWidget {
  const _Heading(this.text, {this.trailing});
  final String text;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.fromLTRB(2, 6, 0, 8),
        child: Row(children: [
          Expanded(
            child: Text(text.toUpperCase(),
                style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: KColors.inkMuted, letterSpacing: 0.4)),
          ),
          ?trailing,
        ]),
      );
}

class _AddFarmerForm extends StatefulWidget {
  const _AddFarmerForm();
  @override
  State<_AddFarmerForm> createState() => _AddFarmerFormState();
}

class _AddFarmerFormState extends State<_AddFarmerForm> {
  final _name = TextEditingController();
  final _phone = TextEditingController();
  final _nid = TextEditingController();
  final _addressLine = TextEditingController();
  bool _busy = false;
  String? _error;

  // Address: division → district → thana, then the village/road line.
  List<Json>? _divisions;
  List<Json> _districts = const [];
  List<Json>? _thanas; // null while loading for the chosen district
  String? _divisionId;
  String? _districtId;
  String? _thanaId;

  @override
  void initState() {
    super.initState();
    _loadPlaces();
  }

  Future<void> _loadPlaces() async {
    try {
      final data = await context.api.get('/api/mobile/v1/locations');
      if (!mounted) return;
      setState(() {
        _divisions = (data['divisions'] as List).map((e) => Json.from(e as Map)).toList();
        _districts = (data['districts'] as List).map((e) => Json.from(e as Map)).toList();
      });
    } catch (e) {
      if (mounted) setState(() => _error = errorText(context, e));
    }
  }

  Future<void> _loadThanas(String districtId) async {
    try {
      final data = await context.api.get('/api/locations/thanas', query: {'district': districtId});
      // Ignore an answer for a district that is no longer chosen.
      if (!mounted || _districtId != districtId) return;
      setState(() => _thanas = (data['thanas'] as List).map((e) => Json.from(e as Map)).toList());
    } catch (e) {
      if (mounted) setState(() => _error = errorText(context, e));
    }
  }

  String _place(Json p) => context.lang == 'bn' ? '${p['nameBn'] ?? p['nameEn']}' : '${p['nameEn']}';

  bool get _valid =>
      _name.text.trim().length >= 2 &&
      isValidBdPhone(_phone.text) &&
      RegExp(r'^\d{10,17}$').hasMatch(_nid.text.trim()) &&
      _divisionId != null &&
      _districtId != null &&
      _thanaId != null &&
      _addressLine.text.trim().length >= 2;

  Future<void> _send() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final data = await context.api.post('/api/steward/farmers', {
        'fullName': _name.text.trim(),
        'phone': _phone.text.trim(),
        'nidNumber': _nid.text.trim(),
        'divisionId': _divisionId,
        'districtId': _districtId,
        'thanaId': _thanaId,
        'addressLine': _addressLine.text.trim(),
      });
      if (mounted) Navigator.of(context).pop((data['devOtp'] as String?) ?? '');
    } catch (e) {
      if (mounted) setState(() => _error = errorText(context, e));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l = context.l;
    final divisions = _divisions;
    final districts = _districts.where((d) => d['divisionId'] == _divisionId).toList();
    final thanas = _thanas;
    return FormSheet(
      title: l.addFarmer,
      submitLabel: l.addFarmer,
      busy: _busy,
      error: _error,
      enabled: _valid,
      onSubmit: _send,
      children: [
        TextField(controller: _name, textCapitalization: TextCapitalization.words, onChanged: (_) => setState(() {}),
            decoration: InputDecoration(labelText: l.fullName)),
        TextField(controller: _phone, keyboardType: TextInputType.phone, onChanged: (_) => setState(() {}),
            decoration: InputDecoration(labelText: l.phoneLabel, hintText: l.phoneHint)),
        TextField(controller: _nid, keyboardType: TextInputType.number, onChanged: (_) => setState(() {}),
            decoration: InputDecoration(labelText: l.nidNumber, helperText: l.nidHint)),
        Text(l.farmerAddress, style: const TextStyle(fontWeight: FontWeight.w700)),
        if (divisions == null)
          const Center(child: Padding(padding: EdgeInsets.all(12), child: CircularProgressIndicator()))
        else ...[
          ChoiceField(
            label: l.division,
            value: _divisionId,
            options: {for (final d in divisions) '${d['id']}': _place(d)},
            onChanged: (v) => setState(() {
              _divisionId = v;
              _districtId = null;
              _thanaId = null;
              _thanas = null;
            }),
          ),
          // Keys reset a dropdown when the level above it changes.
          if (_divisionId != null)
            ChoiceField(
              key: ValueKey('district-$_divisionId'),
              label: l.district,
              value: _districtId,
              options: {for (final d in districts) '${d['id']}': _place(d)},
              onChanged: (v) {
                setState(() {
                  _districtId = v;
                  _thanaId = null;
                  _thanas = null;
                });
                if (v != null) _loadThanas(v);
              },
            ),
          if (_districtId != null)
            thanas == null
                ? const Center(child: Padding(padding: EdgeInsets.all(8), child: CircularProgressIndicator()))
                : ChoiceField(
                    key: ValueKey('thana-$_districtId'),
                    label: l.thanaLabel,
                    value: _thanaId,
                    options: {for (final t in thanas) '${t['id']}': _place(t)},
                    onChanged: (v) => setState(() => _thanaId = v),
                  ),
          TextField(controller: _addressLine, minLines: 1, maxLines: 2, onChanged: (_) => setState(() {}),
              decoration: InputDecoration(labelText: l.addressLineLabel, hintText: l.addressLineHint)),
        ],
      ],
    );
  }
}

/// Bottom sheet: pick one of the steward's activated farmers for a batch.
class AssignFarmerSheet extends StatefulWidget {
  const AssignFarmerSheet({super.key, required this.investmentId});
  final String investmentId;
  @override
  State<AssignFarmerSheet> createState() => _AssignFarmerSheetState();
}

class _AssignFarmerSheetState extends State<AssignFarmerSheet> {
  final _search = TextEditingController();
  List<Json>? _farmers;
  String? _picked;
  bool _busy = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      final data = await context.api.get('/api/mobile/v1/steward/farmers');
      if (!mounted) return;
      setState(() => _farmers = (data['farmers'] as List).map((e) => Json.from(e as Map)).where((f) => f['status'] == 'active').toList());
    } catch (e) {
      if (mounted) setState(() => _error = errorText(context, e));
    }
  }

  Future<void> _assign() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await context.api.post('/api/steward/investments/${widget.investmentId}/assign', {'farmer_id': _picked});
      if (mounted) Navigator.of(context).pop(true);
    } catch (e) {
      if (mounted) setState(() => _error = errorText(context, e));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l = context.l;
    final farmers = _farmers;
    // The picked farmer stays visible even when the search hides them.
    final shown = farmers
        ?.where((f) => f['id'] == _picked || matchesQuery(_search.text, [f['fullName'], f['phone']]))
        .toList();
    return FormSheet(
      title: l.assignFarmer,
      submitLabel: l.assignFarmer,
      busy: _busy,
      error: _error,
      enabled: _picked != null,
      onSubmit: _assign,
      children: [
        if (farmers == null)
          const Center(child: Padding(padding: EdgeInsets.all(20), child: CircularProgressIndicator()))
        else if (farmers.isEmpty)
          InfoBanner(text: l.noActiveFarmers, tone: Tone.warning)
        else ...[
          if (farmers.length > 4)
            SearchField(controller: _search, hint: l.searchFarmers, onChanged: (_) => setState(() {})),
          if (shown!.isEmpty)
            Padding(padding: const EdgeInsets.all(12), child: Text(l.noMatches, textAlign: TextAlign.center))
          else
            RadioGroup<String>(
              groupValue: _picked,
              onChanged: (v) => setState(() => _picked = v),
              child: Column(children: [
                for (final f in shown)
                  Card(
                    child: RadioListTile<String>(
                      value: '${f['id']}',
                      title: Text('${f['fullName'] ?? '—'}', style: const TextStyle(fontWeight: FontWeight.w600)),
                      subtitle: Text('${f['phone'] ?? ''} · ${l.activeBatchesCount((f['activeBatches'] as num?)?.toInt() ?? 0)}'),
                    ),
                  ),
              ]),
            ),
        ],
      ],
    );
  }
}

String _offeringStatus(BuildContext context, String s) {
  final l = context.l;
  return switch (s) {
    'approved' => l.offeringStatus_approved,
    'pending_approval' => l.offeringStatus_pending_approval,
    'paused' => l.offeringStatus_paused,
    'closed' => l.offeringStatus_closed,
    'rejected' => l.offeringStatus_rejected,
    _ => s,
  };
}

Tone _offeringTone(String s) => toneFor(s == 'approved' ? 'active' : s);

class _UnitsBar extends StatelessWidget {
  const _UnitsBar({required this.funded, required this.offered});
  final int funded;
  final int offered;

  @override
  Widget build(BuildContext context) => ClipRRect(
        borderRadius: BorderRadius.circular(4),
        child: LinearProgressIndicator(
          value: offered == 0 ? 0 : (funded / offered).clamp(0, 1).toDouble(),
          minHeight: 6,
          backgroundColor: KColors.stone,
          color: KColors.brand,
        ),
      );
}

class StewardPlansScreen extends StatelessWidget {
  const StewardPlansScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final l = context.l;
    final lang = context.lang;
    return Scaffold(
      appBar: AppBar(title: Text(l.myPlansTitle)),
      body: Loader<List<Json>>(
        load: () async {
          final data = await context.api.get('/api/mobile/v1/steward/plans');
          return (data['plans'] as List).map((e) => Json.from(e as Map)).toList();
        },
        builder: (context, plans, _) => plans.isEmpty
            ? ListView(children: [EmptyView(icon: Icons.assignment_outlined, title: l.noStewardPlans, body: l.noStewardPlansHint)])
            : ListView(
                padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
                children: [
                  ResponsiveBody(
                    child: Column(children: [
                      for (final p in plans)
                        Padding(
                          padding: const EdgeInsets.only(bottom: 10),
                          child: Card(
                            clipBehavior: Clip.antiAlias,
                            child: InkWell(
                              onTap: () => context.push('/steward-plans/${p['id']}'),
                              child: Padding(
                                padding: const EdgeInsets.all(16),
                                child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                                  Row(children: [
                                    Expanded(
                                      child: Text(planName(lang, p['planEn'] as String?, p['planBn'] as String?),
                                          style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
                                    ),
                                    StatusChip(_offeringStatus(context, '${p['status']}'), tone: _offeringTone('${p['status']}')),
                                  ]),
                                  const SizedBox(height: 8),
                                  KeyValue(l.unitPrice, bdt(p['unitPrice'] as num)),
                                  KeyValue(l.estReturn, roiText(p['roiMin'] as num, p['roiMax'] as num)),
                                  KeyValue(l.unitsLabel, l.fundedOf((p['unitsFunded'] as num).toInt(), (p['unitsOffered'] as num).toInt())),
                                  const SizedBox(height: 6),
                                  _UnitsBar(funded: (p['unitsFunded'] as num).toInt(), offered: (p['unitsOffered'] as num).toInt()),
                                  const SizedBox(height: 8),
                                  Row(children: [
                                    Expanded(
                                      child: Text(
                                        '${l.openInterestsCount((p['openInterests'] as num).toInt())} · ${l.activeBatchesCount((p['activeBatches'] as num).toInt())}',
                                        style: TextStyle(
                                          fontSize: 12.5,
                                          color: (p['openInterests'] as num) > 0 ? KColors.warning : KColors.inkSecondary,
                                          fontWeight: (p['openInterests'] as num) > 0 ? FontWeight.w600 : null,
                                        ),
                                      ),
                                    ),
                                    const Icon(Icons.chevron_right, color: KColors.brand),
                                  ]),
                                  if (p['status'] == 'rejected' && p['rejectionReason'] != null)
                                    Padding(
                                      padding: const EdgeInsets.only(top: 8),
                                      child: InfoBanner(text: '${p['rejectionReason']}', tone: Tone.danger),
                                    ),
                                ]),
                              ),
                            ),
                          ),
                        ),
                    ]),
                  ),
                ],
              ),
      ),
    );
  }
}

/// Steward: one of their plans: terms, units, the interests investors sent
/// and the batches it produced.
class StewardPlanDetailScreen extends StatelessWidget {
  const StewardPlanDetailScreen({super.key, required this.id});
  final String id;

  @override
  Widget build(BuildContext context) {
    final l = context.l;
    final lang = context.lang;
    return Scaffold(
      appBar: AppBar(title: Text(l.planTerms)),
      body: Loader<Json>(
        load: () => context.api.get('/api/mobile/v1/steward/plans/$id'),
        builder: (context, data, _) {
          final p = Json.from(data['plan'] as Map);
          final interests = (data['interests'] as List).map((e) => Json.from(e as Map)).toList();
          final batches = (data['batches'] as List).map((e) => InvestmentSummary(Json.from(e as Map))).toList()
            ..sort((a, b) => (a.settled ? 1 : 0) - (b.settled ? 1 : 0));
          final open = interests.where((i) => i['status'] == 'submitted' || i['status'] == 'under_review').length;
          final funded = (p['unitsFunded'] as num).toInt();
          final offered = (p['unitsOffered'] as num).toInt();
          final where = [
            planName(lang, p['categoryEn'] as String?, p['categoryBn'] as String?),
            planName(lang, p['districtEn'] as String?, p['districtBn'] as String?),
          ].where((s) => s.isNotEmpty).join(' · ');
          final public = p['status'] == 'approved' && p['planStatus'] == 'open';
          return ListView(
            padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
            children: [
              ResponsiveBody(
                child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                        Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          Expanded(
                            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                              Text(planName(lang, p['planEn'] as String?, p['planBn'] as String?),
                                  style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w800)),
                              if (where.isNotEmpty)
                                Text(where, style: const TextStyle(fontSize: 13, color: KColors.inkSecondary)),
                            ]),
                          ),
                          StatusChip(_offeringStatus(context, '${p['status']}'), tone: _offeringTone('${p['status']}')),
                        ]),
                        if (p['status'] == 'rejected' && p['rejectionReason'] != null) ...[
                          const SizedBox(height: 10),
                          InfoBanner(text: '${p['rejectionReason']}', tone: Tone.danger),
                        ],
                        const SizedBox(height: 10),
                        KeyValue(l.unitPrice, bdt(p['unitPrice'] as num)),
                        KeyValue(l.estReturn, roiText(p['roiMin'] as num, p['roiMax'] as num)),
                        if (p['durationMonths'] != null) KeyValue(l.duration, l.monthsCount((p['durationMonths'] as num).toInt())),
                        KeyValue(l.unitsLabel, l.fundedOf(funded, offered)),
                        const SizedBox(height: 6),
                        _UnitsBar(funded: funded, offered: offered),
                        const SizedBox(height: 4),
                        Text(l.unitsLeft((offered - funded).clamp(0, offered)),
                            style: const TextStyle(fontSize: 12, color: KColors.inkMuted)),
                        if (public) ...[
                          const SizedBox(height: 12),
                          OutlinedButton.icon(
                            onPressed: () => context.push('/explore/$id'),
                            icon: const Icon(Icons.visibility_outlined, size: 18),
                            label: Text(l.viewAsInvestor),
                          ),
                        ],
                      ]),
                    ),
                  ),
                  const SizedBox(height: 12),
                  _Heading(
                    '${l.interestsToReview} (${interests.length})',
                    trailing: open > 0
                        ? TextButton(onPressed: () => context.go('/approvals'), child: Text('${l.reviewInterests} ($open)'))
                        : null,
                  ),
                  if (interests.isEmpty)
                    Card(child: Padding(padding: const EdgeInsets.all(16), child: Text(l.noPlanInterests)))
                  else
                    Card(
                      child: Column(children: [
                        for (final i in interests) ...[
                          ListTile(
                            title: Text('${i['name'] ?? l.guest}${i['guest'] == true ? ' · ${l.guest}' : ''}',
                                style: const TextStyle(fontWeight: FontWeight.w600)),
                            subtitle: Text('${i['reference']} · ${dateText(lang, i['createdAt'])}'),
                            trailing: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.end, children: [
                              Text(l.unitsCount((i['units'] as num?)?.toInt() ?? 0), style: const TextStyle(fontWeight: FontWeight.w700)),
                              const SizedBox(height: 4),
                              StatusChip(label(lang, 'status', i['status'] as String?), tone: toneFor('${i['status']}')),
                            ]),
                          ),
                          if (i != interests.last) const Divider(indent: 16, endIndent: 16),
                        ],
                      ]),
                    ),
                  const SizedBox(height: 12),
                  _Heading('${l.batchesTitle} (${batches.length})'),
                  if (batches.isEmpty)
                    Card(child: Padding(padding: const EdgeInsets.all(16), child: Text(l.noPlanBatches)))
                  else
                    for (final b in batches) BatchCard(item: b),
                ]),
              ),
            ],
          );
        },
      ),
    );
  }
}
