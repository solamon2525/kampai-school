class_name RunnerObjectPool
extends Node
## Generic bounded reusable Node2D pool for obstacles, coins, gates, and VFX.

@export var max_size: int = 64

var _factory: Callable = Callable()
var _parent: Node = null
var _available: Array[Node2D] = []
var _active: Array[Node2D] = []

func _init(factory: Callable = Callable(), p_max_size: int = 64, parent: Node = null) -> void:
	configure(factory, p_max_size, parent)

func configure(factory: Callable, p_max_size: int = 64, parent: Node = null) -> void:
	_factory = factory
	max_size = maxi(1, p_max_size)
	_parent = parent

func acquire() -> Node2D:
	_prune_invalid()
	var node: Node2D = null
	while not _available.is_empty():
		var candidate: Node2D = _available.pop_back() as Node2D
		if is_instance_valid(candidate):
			node = candidate
			break
	if node == null:
		if _active.size() >= max_size:
			return null
		if _factory.is_valid():
			var created: Variant = _factory.call()
			if created is Node2D:
				node = created as Node2D
		if node == null:
			node = Node2D.new()
		if is_instance_valid(_parent) and node.get_parent() == null:
			_parent.add_child(node)
	node.visible = true
	node.process_mode = Node.PROCESS_MODE_INHERIT
	_active.append(node)
	return node

func release(node: Node2D) -> void:
	if not is_instance_valid(node):
		_prune_invalid()
		return
	var idx: int = _active.find(node)
	if idx < 0:
		return
	_active.remove_at(idx)
	node.visible = false
	node.process_mode = Node.PROCESS_MODE_DISABLED
	if _available.size() + _active.size() < max_size:
		_available.append(node)
	else:
		node.queue_free()

func release_all() -> void:
	var snapshot: Array[Node2D] = _active.duplicate()
	for node: Node2D in snapshot:
		release(node)

func active_count() -> int:
	_prune_invalid()
	return _active.size()

func pooled_count() -> int:
	_prune_invalid()
	return _available.size()

func clear() -> void:
	for node: Node2D in _active:
		if is_instance_valid(node):
			node.free()
	for node: Node2D in _available:
		if is_instance_valid(node):
			node.free()
	_active.clear()
	_available.clear()

func _prune_invalid() -> void:
	var kept_active: Array[Node2D] = []
	for node: Node2D in _active:
		if is_instance_valid(node):
			kept_active.append(node)
	_active = kept_active
	var kept_avail: Array[Node2D] = []
	for node: Node2D in _available:
		if is_instance_valid(node):
			kept_avail.append(node)
	_available = kept_avail
